const express = require('express');
const { register, login, getMe, makeAdmin } = require('../controllers/authController');
const authMiddleware = require('../middleware/authMiddleware');
const superadminMiddleware = require('../middleware/superadminMiddleware');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', authMiddleware, getMe);
router.post('/make-admin', authMiddleware, superadminMiddleware, makeAdmin);

module.exports = router;

