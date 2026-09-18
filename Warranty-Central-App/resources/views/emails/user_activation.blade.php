<!DOCTYPE html>
<html>
<head>
    <title>Kích hoạt tài khoản</title>
</head>
<body>
    <h2>Xin chào {{ $user->name }},</h2>
    <p>Bạn vừa được cấp một tài khoản nhân viên trên hệ thống Warranty Central.</p>
    <p>Để bắt đầu sử dụng, vui lòng bấm vào nút bên dưới để thiết lập mật khẩu và kích hoạt tài khoản của bạn:</p>
    <br>
    <a href="{{ url('/activate/' . $token . '?email=' . urlencode($user->email)) }}" style="padding: 10px 20px; background-color: #4F46E5; color: #fff; text-decoration: none; border-radius: 5px;">Kích hoạt tài khoản</a>
    <br><br>
    <p>Link này chỉ có giá trị sử dụng 1 lần.</p>
    <p>Trân trọng,<br>Ban Quản Trị.</p>
</body>
</html>
