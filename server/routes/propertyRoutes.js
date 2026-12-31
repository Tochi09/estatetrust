const express = require('express');
const Property = require('../models/Property');
const { protect } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');
const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { location, area, state, type, minPrice, maxPrice, bedrooms, search } = req.query;
    const query = { status: 'Verified', isCustomerVerificationRequest: false };
    if (location && location !== 'All') query.location = { $regex: location, $options: 'i' };
    if (state && state !== 'All') {
      const stateAreaFallbacks = {
        Lagos: ['Lekki', 'Yaba', 'Epe', 'Island', 'Mainland'],
        Abuja: ['Maitama', 'Wuse', 'Gwarinpa', 'Jabi'],
      };
      if (!stateAreaFallbacks[state]) return res.status(400).json({ message: 'Choose Lagos or Abuja as the state' });
      query.$and = [{
        $or: [
          { state },
          {
            state: { $exists: false },
            $or: [
              { location: { $in: stateAreaFallbacks[state].map((name) => new RegExp(`^${name}$`, 'i')) } },
              { address: { $regex: state, $options: 'i' } },
            ],
          },
        ],
      }];
    }
    if (area && area !== 'All') {
      if (!['Island', 'Mainland', 'Lekki', 'Yaba', 'Epe', 'Maitama', 'Wuse', 'Gwarinpa', 'Jabi'].includes(area)) {
        return res.status(400).json({ message: 'Choose a valid local area' });
      }
      const areaTerms = area === 'Island' ? ['Lekki', 'Island']
        : area === 'Mainland' ? ['Yaba', 'Mainland']
          : [area];
      const areaMatcher = { $regex: areaTerms.join('|'), $options: 'i' };
      query.$and = [...(query.$and || []), { $or: [{ location: areaMatcher }, { address: areaMatcher }] }];
    }
    if (type && type !== 'All') query.listingCategory = type;
    if (bedrooms && bedrooms !== 'All') query.bedrooms = { $gte: Number(bedrooms) };
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { location: { $regex: search, $options: 'i' } },
        { address: { $regex: search, $options: 'i' } },
      ];
    }
    const properties = await Property.find(query).populate('seller', 'fullName email phone').populate('salesRep', 'fullName email phone responseSpeed').sort({ createdAt: -1 });
    res.json(properties);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.get('/my-listings', protect, async (req, res) => {
  try { res.json(await Property.find({ seller: req.user._id }).sort({ createdAt: -1 })); }
  catch (err) { res.status(500).json({ message: err.message }); }
});

router.get('/:id', async (req, res) => {
  try {
    const property = await Property.findById(req.params.id).populate('seller', 'fullName email phone').populate('salesRep', 'fullName email phone responseSpeed');
    if (!property) return res.status(404).json({ message: 'Property not found' });
    res.json(property);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

const docFields = upload.fields([
  { name: 'images', maxCount: 5 }, { name: 'govId', maxCount: 1 },
  { name: 'cOfO', maxCount: 1 }, { name: 'surveyPlan', maxCount: 1 }, { name: 'deedOfAssignment', maxCount: 1 },
]);

router.post('/', protect, docFields, async (req, res) => {
  try {
    const { title, description, location, state, address, price, listingCategory, pricePeriod, bedrooms, bathrooms, size, isCustomerVerificationRequest } = req.body;
    const files = req.files || {};
    const imageUrls = files.images ? files.images.map((f) => `/uploads/${f.filename}`) : [];
    const property = await Property.create({
      title: title || `${listingCategory || 'Property'} in ${location || address}`,
      description: description || 'Submitted for verification on EstateTrust.',
      location: location || (address ? address.split(',')[0].trim() : 'Lagos'),
      state: state === 'Abuja' || /abuja/i.test(`${location || ''} ${address || ''}`) ? 'Abuja' : 'Lagos',
      address: address || 'Lagos, Nigeria',
      price: Number(price) || 0,
      listingCategory: listingCategory || 'House for sale',
      pricePeriod: pricePeriod || (listingCategory === 'Flat for rent' ? 'per year' : 'total'),
      bedrooms: Number(bedrooms) || 0, bathrooms: Number(bathrooms) || 0, size: size || '500 sqm',
      images: imageUrls, seller: req.user._id,
      isCustomerVerificationRequest: isCustomerVerificationRequest === 'true' || isCustomerVerificationRequest === true,
      status: 'Pending',
      documents: {
        govId: { status: files.govId ? 'Uploaded' : 'Missing', fileUrl: files.govId ? `/uploads/${files.govId[0].filename}` : '' },
        cOfO: { status: files.cOfO ? 'Uploaded' : 'Missing', fileUrl: files.cOfO ? `/uploads/${files.cOfO[0].filename}` : '' },
        surveyPlan: { status: files.surveyPlan ? 'Uploaded' : 'Missing', fileUrl: files.surveyPlan ? `/uploads/${files.surveyPlan[0].filename}` : '' },
        deedOfAssignment: { status: files.deedOfAssignment ? 'Uploaded' : 'Missing', fileUrl: files.deedOfAssignment ? `/uploads/${files.deedOfAssignment[0].filename}` : '' },
      },
      registryComparison: { registryReference: `LAG/2026/${Math.floor(10000 + Math.random() * 90000)}`, registeredOwner: req.user.fullName, plotSize: size || '648 sqm' },
    });
    res.status(201).json(property);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.put('/:id', protect, async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);
    if (!property) return res.status(404).json({ message: 'Property not found' });
    if (req.user.role !== 'Admin' && property.seller.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only update your own properties' });
    }
    const editableFields = ['title', 'description', 'location', 'state', 'address', 'price', 'listingCategory', 'pricePeriod', 'bedrooms', 'bathrooms', 'size'];
    editableFields.forEach((field) => {
      if (req.body[field] !== undefined) property[field] = req.body[field];
    });
    property.status = 'Pending';
    await property.save();
    res.json(property);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.delete('/:id', protect, async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);
    if (!property) return res.status(404).json({ message: 'Property not found' });
    if (req.user.role !== 'Admin' && property.seller.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only delete your own properties' });
    }
    await property.deleteOne();
    res.json({ message: 'Property deleted' });
  }
  catch (err) { res.status(500).json({ message: err.message }); }
});
module.exports = router;
