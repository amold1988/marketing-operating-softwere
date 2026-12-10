const router = require('express').Router();
const c = require('../controllers/taskController');
const { protect } = require('../middleware/auth');
const { requirePermission: perm } = require('../middleware/permission');

router.use(protect);
// static paths first (before /:id)
router.get('/stats',       perm('tasks_view'),   c.getStats);
router.get('/leaderboard', perm('tasks_view'),   c.getLeaderboard);

router.route('/')
  .get (perm('tasks_view'),   c.getTasks)
  .post(perm('tasks_create'), c.createTask);

router.route('/:id')
  .get   (perm('tasks_view'),   c.getTask)
  .put   (perm('tasks_create'), c.updateTask)
  .delete(perm('tasks_create'), c.deleteTask);

// workflow (assignee-only checks are enforced inside the controller)
router.post('/:id/start',    perm('tasks_view'),   c.startTask);
router.post('/:id/submit',   perm('tasks_view'),   c.submitTask);
router.post('/:id/resubmit', perm('tasks_view'),   c.resubmitTask);
router.post('/:id/comment',  perm('tasks_view'),   c.addComment);
router.post('/:id/verify',   perm('tasks_verify'), c.verifyTask);

module.exports = router;
