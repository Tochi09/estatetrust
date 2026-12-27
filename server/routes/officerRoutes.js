const express = require('express');
const Property = require('../models/Property');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const router = express.Router();

router.get('/queue', protect, authorizeRoles('Officer', 'Admin'), async (req, res) => {
  try {
    const allProperties = await Property.find().populate('seller', 'fullName email phone').sort({ createdAt: -1 });
    const awaitingReview = allProperties.filter((p) => p.status === 'Pending' || p.status === 'Site Visit Requested').length;
    const verified = allProperties.filter((p) => p.status === 'Verified').length;
    const rejected = allProperties.filter((p) => p.status === 'Rejected').length;
    let missingDocsCount = 0;
    allProperties.forEach((p) => {
      if (p.documents.govId.status === 'Missing') missingDocsCount++;
      if (p.documents.cOfO.status === 'Missing') missingDocsCount++;
      if (p.documents.surveyPlan.status === 'Missing') missingDocsCount++;
      if (p.documents.deedOfAssignment.status === 'Missing') missingDocsCount++;
    });
    res.json({ stats: { awaitingReview, verified, rejected, missingDocsCount }, queue: allProperties });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/verify/:id', protect, authorizeRoles('Officer', 'Admin'), async (req, res) => {
  try {
    const { decision, remarks, officerChecks } = req.body;
    const property = await Property.findById(req.params.id);
    if (!property) return res.status(404).json({ message: 'Property not found' });
    property.status = decision;
    if (remarks !== undefined) property.officerRemarks = remarks;
    if (officerChecks) property.officerChecks = officerChecks;
    await property.save();
    res.json({ message: `Property marked as ${decision}`, property });
  } catch (err) { res.status(500).json({ message: err.message }); }
});
module.exports = router;
