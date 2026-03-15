var express = require('express');
var router = express.Router();
let userModel = require("../schemas/users");
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');

const privateKey = fs.readFileSync(path.join(__dirname, '../keys/private.pem'), 'utf8');
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1d';

/* POST: Login */
router.post("/login", async function (req, res, next) {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).send({
                success: false,
                message: "Username và password không được để trống"
            });
        }

        const user = await userModel.findUnique({
            where: { username },
            include: { role: true }
        });

        if (!user) {
            return res.status(401).send({
                success: false,
                message: "Username hoặc password không chính xác"
            });
        }

        if (!user.status) {
            return res.status(403).send({
                success: false,
                message: "Tài khoản của bạn chưa được kích hoạt hoặc đã bị khóa"
            });
        }

        let isPasswordValid = false;
        try {
            isPasswordValid = await bcrypt.compare(password, user.password);
        } catch (err) {
            isPasswordValid = (password === user.password);
        }

        if (!isPasswordValid) {
            return res.status(401).send({
                success: false,
                message: "Username hoặc password không chính xác"
            });
        }

        // Tạo JWT với RS256
        const token = jwt.sign(
            { id: user.id, username: user.username, role: user.role.name },
            privateKey,
            { expiresIn: JWT_EXPIRES_IN, algorithm: 'RS256' }
        );

        await userModel.update({
            where: { id: user.id },
            data: { loginCount: { increment: 1 } }
        });

        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            maxAge: 24 * 60 * 60 * 1000
        });

        res.send({
            success: true,
            message: "Đăng nhập thành công",
            token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                fullName: user.fullName,
                role: user.role.name,
                avatarUrl: user.avatarUrl
            }
        });
    } catch (error) {
        res.status(500).send({ success: false, message: error.message });
    }
});

const authMiddleware = require("../lib/authMiddleware");

/* POST: Change Password */
router.post("/change-password", authMiddleware, async function (req, res, next) {
    try {
        const { oldPassword, newPassword } = req.body;
        const userId = req.user.id;

        if (!oldPassword || !newPassword) {
            return res.status(400).send({
                success: false,
                message: "Old password và new password không được để trống"
            });
        }

        const passwordRegex = /^(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#$%^&*(),.?":{}|<>]).{8,}$/;
        if (!passwordRegex.test(newPassword)) {
            return res.status(400).send({
                success: false,
                message: "Mật khẩu mới phải có ít nhất 8 ký tự, bao gồm 1 chữ hoa, 1 chữ số và 1 ký tự đặc biệt"
            });
        }

        const user = await userModel.findUnique({
            where: { id: userId }
        });

        if (!user) {
            return res.status(404).send({ success: false, message: "Không tìm thấy người dùng" });
        }

        const isMatch = await bcrypt.compare(oldPassword, user.password);
        if (!isMatch) {
            return res.status(400).send({ success: false, message: "Mật khẩu cũ không chính xác" });
        }

        if (oldPassword === newPassword) {
            return res.status(400).send({ success: false, message: "Mật khẩu mới không được trùng với mật khẩu cũ" });
        }

        const saltRounds = 10;
        const hashedNewPassword = await bcrypt.hash(newPassword, saltRounds);

        await userModel.update({
            where: { id: userId },
            data: { password: hashedNewPassword }
        });

        res.send({ success: true, message: "Đổi mật khẩu thành công" });
    } catch (error) {
        res.status(500).send({ success: false, message: error.message });
    }
});

/* POST: Logout */
router.post("/logout", function (req, res, next) {
    res.clearCookie('token');
    res.send({ success: true, message: "Đăng xuất thành công" });
});

/* GET: Get current user information */
router.get("/me", authMiddleware, async function (req, res, next) {
    try {
        const userId = req.user.id;

        // Tìm thông tin đầy đủ của user trong DB dựa trên ID từ token
        const user = await userModel.findUnique({
            where: { id: userId },
            include: { role: true }
        });

        if (!user) {
            return res.status(404).send({ success: false, message: "Không tìm thấy người dùng" });
        }

        // Trả về thông tin user (loại bỏ password để bảo mật)
        res.send({
            success: true,
            data: {
                id: user.id,
                username: user.username,
                email: user.email,
                fullName: user.fullName,
                avatarUrl: user.avatarUrl,
                role: user.role.name,
                loginCount: user.loginCount,
                createdAt: user.createdAt
            }
        });
    } catch (error) {
        res.status(500).send({ success: false, message: error.message });
    }
});

module.exports = router;
