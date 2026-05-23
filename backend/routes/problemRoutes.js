const express = require('express');
const { getProblems, getProblemById, createProblem } = require('../controllers/problemController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', getProblems);
router.get('/:id', getProblemById);
router.post('/', createProblem); // Can be authenticated if desired: authMiddleware

module.exports = router;
