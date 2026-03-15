var express = require('express');
var router = express.Router();
let userModel = require("../schemas/users");
const bcrypt = require('bcrypt');
const saltRounds = 10;

const authMiddleware = require("../lib/authMiddleware");

/* GET all users */
router.get('/', authMiddleware, async function (req, res, next) {
  try {
    let result = await userModel.findMany({
      include: { role: true }
    });
    res.send({ success: true, data: result });
  } catch (error) {
    res.status(500).send({ success: false, message: error.message });
  }
});

/* POST: Create a new user */
router.post("/", async function (req, res, next) {
  try {
    const { username, password, email, fullName, avatarUrl, roleId } = req.body;

    // Kiểm tra các trường không được để trống
    if (!username || !password || !email || !fullName || !roleId) {
      return res.status(400).send({
        success: false,
        message: "Các trường username, password, email, fullName, roleId không được để trống"
      });
    }

    // Kiểm tra định dạng email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).send({
        success: false,
        message: "Email không đúng định dạng"
      });
    }

    // Kiểm tra độ mạnh của mật khẩu (ít nhất 1 hoa, 1 đặc biệt, 1 số)
    const passwordRegex = /^(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#$%^&*(),.?":{}|<>]).{8,}$/;
    if (!passwordRegex.test(password)) {
      return res.status(400).send({
        success: false,
        message: "Mật khẩu phải có ít nhất 8 ký tự, bao gồm 1 chữ hoa, 1 chữ số và 1 ký tự đặc biệt"
      });
    }

    // Mã hóa mật khẩu trước khi lưu
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    const result = await userModel.create({
      data: {
        username,
        password: hashedPassword,
        email,
        fullName,
        avatarUrl,
        roleId: parseInt(roleId)
      }
    });
    res.status(201).send({ success: true, data: result });
  } catch (error) {
    res.status(400).send({ success: false, message: error.message });
  }
});

/* POST: Enable user status */
router.post("/enable", async function (req, res, next) {
  try {
    const { email, username } = req.body;
    const result = await userModel.updateMany({
      where: { email, username },
      data: { status: true }
    });

    if (result.count > 0) {
      res.send({ success: true, message: `Đã kích hoạt ${result.count} người dùng`, count: result.count });
    } else {
      res.status(404).send({ success: false, message: "Không tìm thấy người dùng phù hợp" });
    }
  } catch (error) {
    res.status(500).send({ success: false, message: error.message });
  }
});

/* POST: Disable user status */
router.post("/disable", async function (req, res, next) {
  try {
    const { email, username } = req.body;
    const result = await userModel.updateMany({
      where: { email, username },
      data: { status: false }
    });

    if (result.count > 0) {
      res.send({ success: true, message: `Đã vô hiệu hóa ${result.count} người dùng`, count: result.count });
    } else {
      res.status(404).send({ success: false, message: "Không tìm thấy người dùng phù hợp" });
    }
  } catch (error) {
    res.status(500).send({ success: false, message: error.message });
  }
});

/* PUT: Update a user by ID */
router.put("/:id", async function (req, res, next) {
  try {
    const id = parseInt(req.params.id);
    const data = req.body;

    // Kiểm tra các trường không được để trống nếu có truyền lên
    for (let key in data) {
      if (data[key] === "" || data[key] === null || data[key] === undefined) {
        return res.status(400).send({
          success: false,
          message: `Trường ${key} không được để trống`
        });
      }
    }

    // Kiểm tra định dạng email nếu có cập nhật email
    if (data.email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(data.email)) {
        return res.status(400).send({
          success: false,
          message: "Email không đúng định dạng"
        });
      }
    }

    // Kiểm tra độ mạnh của mật khẩu nếu có cập nhật mật khẩu
    if (data.password) {
      const passwordRegex = /^(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#$%^&*(),.?":{}|<>]).{8,}$/;
      if (!passwordRegex.test(data.password)) {
        return res.status(400).send({
          success: false,
          message: "Mật khẩu phải có ít nhất 8 ký tự, bao gồm 1 chữ hoa, 1 chữ số và 1 ký tự đặc biệt"
        });
      }
    }

    // Đảm bảo roleId là kiểu số nếu có truyền lên
    if (data.roleId) data.roleId = parseInt(data.roleId);

    // Mã hóa mật khẩu nếu có truyền lên để cập nhật
    if (data.password) {
      data.password = await bcrypt.hash(data.password, saltRounds);
    }

    const result = await userModel.update({
      where: { id: id },
      data: data
    });
    res.send({ success: true, message: "User updated successfully", data: result });
  } catch (error) {
    res.status(400).send({ success: false, message: error.message });
  }
});

/* DELETE: Delete a user by ID */
router.delete("/:id", async function (req, res, next) {
  try {
    let id = parseInt(req.params.id);
    const result = await userModel.delete({
      where: { id: id }
    });
    res.send({ success: true, message: "User deleted successfully", data: result });
  } catch (error) {
    res.status(400).send({ success: false, message: error.message });
  }
});

module.exports = router;
