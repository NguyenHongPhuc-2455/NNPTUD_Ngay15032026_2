var express = require("express");
var router = express.Router();
let roleModel = require("../schemas/roles");

/* GET all roles */
router.get("/", async function (req, res, next) {
    try {
        let result = await roleModel.findMany();
        res.send({ success: true, data: result });
    } catch (error) {
        res.status(500).send({ success: false, message: error.message });
    }
});

/* POST: Create a new role */
router.post("/", async function (req, res, next) {
    try {
        const { name, description } = req.body;
        const result = await roleModel.create({
            data: { name, description }
        });
        res.status(201).send({ success: true, data: result });
    } catch (error) {
        res.status(400).send({ success: false, message: error.message });
    }
});

/* GET: Lấy tất cả user thuộc một Role ID */
router.get("/:id/users", async function (req, res, next) {
    try {
        let id = parseInt(req.params.id);
        let result = await roleModel.findUnique({
            where: { id: id },
            include: {
                users: true
            }
        });

        if (result) {
            res.send({ success: true, roleName: result.name, data: result.users });
        } else {
            res.status(404).send({ success: false, message: "Không tìm thấy Role ID này" });
        }
    } catch (error) {
        res.status(500).send({ success: false, message: error.message });
    }
});

/* PUT: Cập nhật thông tin Role */
router.put("/:id", async function (req, res, next) {
    try {
        const id = parseInt(req.params.id);
        const result = await roleModel.update({
            where: { id: id },
            data: req.body
        });
        res.send({ success: true, message: "Cập nhật quyền thành công", data: result });
    } catch (error) {
        res.status(400).send({ success: false, message: error.message });
    }
});

/* DELETE: Xóa một Role */
router.delete("/:id", async function (req, res, next) {
    try {
        let id = parseInt(req.params.id);
        const result = await roleModel.delete({
            where: { id: id }
        });
        res.send({ success: true, message: "Đã xóa quyền thành công", data: result });
    } catch (error) {
        res.status(400).send({ success: false, message: error.message });
    }
});

module.exports = router;
