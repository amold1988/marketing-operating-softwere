const router   = require('express').Router();
const multer   = require('multer');
const path     = require('path');
const c        = require('../controllers/leadController');
const { protect, authorize } = require('../middleware/auth');

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '../../uploads/temp')),
  filename:    (req, file, cb) => cb(null, `import_${Date.now()}${path.extname(file.originalname)}`),
});
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['.csv','.xlsx','.xls'];
    if (allowed.includes(path.extname(file.originalname).toLowerCase())) cb(null, true);
    else cb(new Error('Only CSV and Excel files allowed'));
  },
});

router.use(protect);

router.get('/stats',              c.getLeadStats);
router.post('/import',            upload.single('file'), c.importLeads);
router.post('/bulk',              c.bulkAction);

router.route('/')
  .get(c.getLeads)
  .post(c.createLead);

router.route('/:id')
  .get(c.getLead)
  .put(c.updateLead)
  .delete(authorize('super_admin','admin'), c.deleteLead);

router.post('/:id/assign',    c.assignLead);
router.post('/:id/follow-up', c.setFollowUp);
router.post('/:id/convert',   c.convertLead);
router.post('/:id/activity',  c.addActivity);

module.exports = router;
