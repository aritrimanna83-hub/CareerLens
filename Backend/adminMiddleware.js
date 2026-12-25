
const User = require("./user");

const adminMiddleware = async (req, res, next) => {
    try {
        const userId = req.user.id;

        const user = await User.findById(userId);

        

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        if (user.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Access denied. Admin only."
            });
        }

        next();

    } catch (error) {
        console.error("Admin Middleware Error:", error);
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = adminMiddleware;
