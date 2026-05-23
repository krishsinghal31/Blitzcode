const express = require('express');
const { submitCode, getSubmissionsByProblem, getUserStats } = require('../controllers/submissionController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/submit', authMiddleware, submitCode);
router.get('/problem/:id', authMiddleware, getSubmissionsByProblem);
router.get('/stats', authMiddleware, getUserStats);

module.exports = router;
