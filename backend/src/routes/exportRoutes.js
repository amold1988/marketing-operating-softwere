const router = require('express').Router();
const c      = require('../controllers/reportController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/pdf',   c.exportPDF);
router.get('/excel', c.exportExcel);
router.get('/csv',   c.exportCSV);

module.exports = router;
