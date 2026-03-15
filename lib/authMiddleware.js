const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');

const publicKey = fs.readFileSync(path.join(__dirname, '../keys/public.pem'), 'utf8');

const authMiddleware = (req, res, next) => {
    // Lấy token từ header Authorization hoặc từ cookie
    const authHeader = req.headers.authorization;
    const token = (authHeader && authHeader.split(' ')[1]) || req.cookies.token;

    if (!token) {
        return res.status(401).send({ success: false, message: "Truy cập bị từ chối. Không tìm thấy token." });
    }

    try {
        const decoded = jwt.verify(token, publicKey, { algorithms: ['RS256'] });
        req.user = decoded;
        next();
    } catch (error) {
        res.status(401).send({ success: false, message: "Token không hợp lệ hoặc đã hết hạn." });
    }
};

module.exports = authMiddleware;
