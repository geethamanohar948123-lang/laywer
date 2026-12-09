const express = require('express');
const { register, login, refresh, logout, me, demoSwitch } = require('../controllers/authController');
const { authenticate } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/refresh', refresh);
router.post('/logout', authenticate, logout);
router.get('/me', authenticate, me);
router.post('/demo-switch', demoSwitch);

module.exports = router;
