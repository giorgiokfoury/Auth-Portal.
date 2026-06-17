// Users CRUD routes (protected).
const express = require('express');
const ctrl = require('../controllers/users.controller');
const { requireAuth } = require('../middleware/auth.middleware');

const router = express.Router();

router.get('/', requireAuth, ctrl.listUsers);
router.post('/', requireAuth, ctrl.createUser);
router.put('/:id', requireAuth, ctrl.updateUser);
router.delete('/:id', requireAuth, ctrl.deleteUser);

module.exports = router;
