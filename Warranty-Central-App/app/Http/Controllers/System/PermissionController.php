<?php

namespace App\Http\Controllers\System;

use App\Http\Controllers\Controller;
use App\Models\Permission;
use App\Models\PermissionLog;
use App\Models\User;
use App\Models\UserPermission;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class PermissionController extends Controller
{
    public function index(Request $request)
    {
        Permission::syncDefinitions();

        $actor = $request->user();
        $canManageAll = $actor->isAdmin() || $actor->hasPermission('permissions.grant');

        $permissions = Permission::query()->orderBy('module')->orderBy('id')->get();
        $staffUsers = User::query()
            ->where('id', '!=', $actor->id)
            ->orderBy('name')
            ->get(['id', 'name', 'email', 'role', 'status']);

        $allUserPermissions = $canManageAll
            ? UserPermission::query()->with(['permission:id,code,name,module', 'granter:id,name'])->get()
            : collect();

        $myDelegatable = UserPermission::query()
            ->where('user_id', $actor->id)
            ->where('can_delegate', true)
            ->where(fn ($q) => $q->whereNull('expires_at')->orWhere('expires_at', '>', now()))
            ->with('permission:id,code,name,module')
            ->get();

        $myGrantedDelegations = UserPermission::query()
            ->where('granted_by', $actor->id)
            ->with(['user:id,name,email', 'permission:id,code,name,module'])
            ->latest()
            ->get();

        $logs = PermissionLog::query()
            ->with(['actor:id,name', 'targetUser:id,name', 'permission:id,code,name'])
            ->when(! $canManageAll, fn ($q) => $q->where('actor_id', $actor->id)->orWhere('target_user_id', $actor->id))
            ->latest('created_at')
            ->limit(40)
            ->get();

        return Inertia::render('Permissions/Index', [
            'canManageAll' => $canManageAll,
            'permissions' => $permissions,
            'staffUsers' => $staffUsers,
            'allUserPermissions' => $allUserPermissions,
            'myDelegatable' => $myDelegatable,
            'myGrantedDelegations' => $myGrantedDelegations,
            'logs' => $logs,
        ]);
    }

    public function updateUserPermissions(Request $request, User $user)
    {
        $actor = $request->user();
        abort_unless($actor->isAdmin() || $actor->hasPermission('permissions.grant'), 403);

        if ($user->isAdmin()) {
            return back()->withErrors(['error' => 'Tài khoản Admin mặc định có toàn quyền hệ thống.']);
        }

        $data = $request->validate([
            'items' => ['present', 'array'],
            'items.*.permission_id' => ['required', 'integer', 'exists:permissions,id'],
            'items.*.can_delegate' => ['boolean'],
            'items.*.expires_at' => ['nullable', 'date'],
        ]);

        DB::transaction(function () use ($actor, $user, $data) {
            $existing = UserPermission::query()->where('user_id', $user->id)->get()->keyBy('permission_id');
            $incomingIds = collect($data['items'])->pluck('permission_id')->map(fn ($v) => (int) $v)->all();

            // Revoke removed permissions + cascade revoke any delegations granted by this user
            foreach ($existing as $permId => $row) {
                if (! in_array((int) $permId, $incomingIds, true)) {
                    $row->delete();
                    PermissionLog::query()->create([
                        'actor_id' => $actor->id,
                        'target_user_id' => $user->id,
                        'permission_id' => $permId,
                        'action' => 'revoke',
                        'note' => 'Thu hồi quyền trực tiếp',
                    ]);
                    $this->cascadeRevokeDelegations($user->id, (int) $permId, $actor->id);
                }
            }

            // Grant or update permissions
            foreach ($data['items'] as $item) {
                $permId = (int) $item['permission_id'];
                $canDelegate = ! empty($item['can_delegate']);
                $expiresAt = ! empty($item['expires_at']) ? $item['expires_at'] : null;

                $wasExisting = $existing->has($permId);
                $prevCanDelegate = $wasExisting ? (bool) $existing[$permId]->can_delegate : false;

                UserPermission::query()->updateOrCreate(
                    ['user_id' => $user->id, 'permission_id' => $permId],
                    [
                        'granted_by' => $actor->id,
                        'can_delegate' => $canDelegate,
                        'expires_at' => $expiresAt,
                    ]
                );

                if (! $wasExisting) {
                    PermissionLog::query()->create([
                        'actor_id' => $actor->id,
                        'target_user_id' => $user->id,
                        'permission_id' => $permId,
                        'action' => 'grant',
                        'note' => $canDelegate ? 'Cấp quyền (cho phép ủy quyền)' : 'Cấp quyền',
                    ]);
                } elseif ($prevCanDelegate && ! $canDelegate) {
                    $this->cascadeRevokeDelegations($user->id, $permId, $actor->id);
                }
            }
        });

        return back()->with('success', "Đã cập nhật phân quyền cho nhân viên {$user->name}.");
    }

    public function delegate(Request $request)
    {
        $actor = $request->user();
        $data = $request->validate([
            'target_user_id' => ['required', 'integer', 'exists:users,id'],
            'permission_id' => ['required', 'integer', 'exists:permissions,id'],
            'expires_at' => ['nullable', 'date'],
        ]);

        if ((int) $data['target_user_id'] === $actor->id) {
            return back()->withErrors(['error' => 'Không thể tự ủy quyền cho chính mình.']);
        }

        if (! $actor->isAdmin()) {
            $hasDelegatable = UserPermission::query()
                ->where('user_id', $actor->id)
                ->where('permission_id', $data['permission_id'])
                ->where('can_delegate', true)
                ->where(fn ($q) => $q->whereNull('expires_at')->orWhere('expires_at', '>', now()))
                ->exists();
            abort_unless($hasDelegatable, 403, 'Bạn không có quyền ủy quyền mục này.');
        }

        UserPermission::query()->updateOrCreate(
            ['user_id' => $data['target_user_id'], 'permission_id' => $data['permission_id']],
            [
                'granted_by' => $actor->id,
                'can_delegate' => false, // delegated permissions cannot be re-delegated further
                'expires_at' => ! empty($data['expires_at']) ? $data['expires_at'] : null,
            ]
        );

        PermissionLog::query()->create([
            'actor_id' => $actor->id,
            'target_user_id' => $data['target_user_id'],
            'permission_id' => $data['permission_id'],
            'action' => 'delegate',
            'note' => 'Ủy quyền / Share quyền từ ' . $actor->name,
        ]);

        return back()->with('success', 'Đã ủy quyền thành công.');
    }

    public function revokeDelegation(Request $request, UserPermission $userPermission)
    {
        $actor = $request->user();
        abort_unless($actor->isAdmin() || $userPermission->granted_by === $actor->id || $actor->hasPermission('permissions.grant'), 403);

        $targetId = $userPermission->user_id;
        $permId = $userPermission->permission_id;
        $userPermission->delete();

        PermissionLog::query()->create([
            'actor_id' => $actor->id,
            'target_user_id' => $targetId,
            'permission_id' => $permId,
            'action' => 'revoke',
            'note' => 'Thu hồi quyền đã ủy quyền',
        ]);

        return back()->with('success', 'Đã thu hồi quyền ủy quyền.');
    }

    private function cascadeRevokeDelegations(int $granterId, int $permissionId, int $actorId): void
    {
        $delegated = UserPermission::query()
            ->where('granted_by', $granterId)
            ->where('permission_id', $permissionId)
            ->get();

        foreach ($delegated as $item) {
            $targetId = $item->user_id;
            $item->delete();
            PermissionLog::query()->create([
                'actor_id' => $actorId,
                'target_user_id' => $targetId,
                'permission_id' => $permissionId,
                'action' => 'revoke',
                'note' => 'Tự động thu hồi dây chuyền do người ủy quyền bị thu hồi quyền',
            ]);
        }
    }
}
