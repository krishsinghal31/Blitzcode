const express = require('express');
const { getProblems, getProblemById, createProblem } = require('../controllers/problemController');
const authMiddleware = require('../middleware/authMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware');

const router = express.Router();

router.get('/', getProblems);
router.get('/:id', getProblemById);
router.post('/', authMiddleware, adminMiddleware, createProblem);

module.exports = router;
