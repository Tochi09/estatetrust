require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Property = require('./models/Property');
const Review = require('./models/Review');
const Negotiation = require('./models/Negotiation');

const seedData = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB for seeding...');
    await User.deleteMany({});
    await Property.deleteMany({});
    await Review.deleteMany({});
    await Negotiation.deleteMany({});

    const password = await bcrypt.hash('Password123', 10);
    await User.create({ fullName: 'System Administrator', email: 'admin@estatetrust.ng', phone: '08010000001', password, role: 'Admin', isVerified: true });
    await User.create({ fullName: 'Officer Tunde Bakare', email: 'officer@estatetrust.ng', phone: '08010000002', password, role: 'Officer', officerId: 'LAG-0041', isVerified: true });
    const customer = await User.create({ fullName: 'Amaka Obi', email: 'amaka@example.com', phone: '08031234567', password, role: 'Customer', isVerified: true });
    const sellerAdebayo = await User.create({ fullName: 'Adebayo Johnson', email: 'adebayo@example.com', phone: '08022223333', password, role: 'Seller', isVerified: true });
    const sellerNgozi = await User.create({ fullName: 'Ngozi Eze', email: 'ngozi@example.com', phone: '08044445555', password, role: 'Seller', isVerified: true });
    const repChioma = await User.create({ fullName: 'Chioma Okafor', email: 'chioma@estatetrust.ng', phone: '08051111111', password, role: 'Sales Rep', isVerified: true, activeClients: 12, responseSpeed: 'Replies under 10 min' });
    const repIbrahim = await User.create({ fullName: 'Ibrahim Musa', email: 'ibrahim@estatetrust.ng', phone: '08052222222', password, role: 'Sales Rep', isVerified: true, activeClients: 8, responseSpeed: 'Replies under 30 min' });
    const repFunke = await User.create({ fullName: 'Funke Adeleke', email: 'funke@estatetrust.ng', phone: '08053333333', password, role: 'Sales Rep', isVerified: true, activeClients: 5, responseSpeed: 'Replies under 1 hour' });

    const verifiedDuplex = await Property.create({
      title: '4-bedroom duplex, Lekki', description: 'Modern luxury 4-bedroom detached duplex with POP finishing, fitted kitchen, and verified C of O.',
      location: 'Lekki', state: 'Lagos', address: 'Admiralty Way, Lekki Phase 1, Lagos', price: 145000000, listingCategory: 'House for sale',
      pricePeriod: 'total', bedrooms: 4, bathrooms: 4, size: '648 sqm', seller: sellerAdebayo._id, salesRep: repIbrahim._id, status: 'Verified',
      documents: { govId: { status: 'Uploaded' }, cOfO: { status: 'Uploaded' }, surveyPlan: { status: 'Uploaded' }, deedOfAssignment: { status: 'Uploaded' } },
      registryComparison: { registryReference: 'LAG/2021/04418', registeredOwner: 'Adebayo Johnson', plotSize: '648 sqm' },
      officerChecks: { identityConfirmed: true, titleMatchesRegistry: true, surveyMatchesLocation: true, noDisputeFound: true },
      officerRemarks: 'All documents verified against Lagos Lands Registry.',
    });

    await Property.create({
      title: '3-bedroom flat', description: 'Spacious newly renovated 3-bedroom apartment in a gated estate in Yaba.',
      location: 'Yaba', state: 'Lagos', address: 'Yaba, Lagos, for rent', price: 2800000, listingCategory: 'Flat for rent',
      pricePeriod: 'per year', bedrooms: 3, bathrooms: 3, size: '250 sqm', seller: sellerAdebayo._id, salesRep: repChioma._id, status: 'Verified',
      documents: { govId: { status: 'Uploaded' }, cOfO: { status: 'Uploaded' }, surveyPlan: { status: 'Uploaded' }, deedOfAssignment: { status: 'Uploaded' } },
    });

    await Property.create({
      title: '4-bedroom duplex, Lekki, for sale', description: 'Newly completed duplex awaiting final deed upload.',
      location: 'Lekki', state: 'Lagos', address: 'Lekki Phase 2, Lagos', price: 150000000, listingCategory: 'House for sale',
      bedrooms: 4, bathrooms: 4, size: '648 sqm', seller: sellerAdebayo._id, salesRep: repIbrahim._id, status: 'Pending',
      documents: { govId: { status: 'Uploaded' }, cOfO: { status: 'Uploaded' }, surveyPlan: { status: 'Uploaded' }, deedOfAssignment: { status: 'Missing' } },
      registryComparison: { registryReference: 'LAG/2021/04418', registeredOwner: 'Adebayo Johnson', plotSize: '648 sqm' },
    });

    await Property.create({
      title: 'Plot of land, Epe, for sale', description: 'Dry fenced 600sqm plot along Epe Expressway.',
      location: 'Epe', state: 'Lagos', address: 'Ilara-Epe Road, Epe, Lagos', price: 8500000, listingCategory: 'Land for sale',
      bedrooms: 0, bathrooms: 0, size: '600 sqm', seller: sellerNgozi._id, salesRep: repFunke._id, status: 'Pending',
      documents: { govId: { status: 'Uploaded' }, cOfO: { status: 'Missing' }, surveyPlan: { status: 'Uploaded' }, deedOfAssignment: { status: 'Missing' } },
      registryComparison: { registryReference: 'EPE/2024/01982', registeredOwner: 'Ngozi Eze', plotSize: '600 sqm' },
    });

    await Property.create({
      title: 'Luxury 3-bedroom residence, Maitama',
      description: 'Elegant residence in a secure Abuja neighborhood with generous living spaces.',
      location: 'Maitama', state: 'Abuja', address: 'Maitama, Abuja, FCT', price: 185000000,
      listingCategory: 'House for sale', pricePeriod: 'total', bedrooms: 3, bathrooms: 4,
      size: '420 sqm', seller: sellerNgozi._id, salesRep: repChioma._id, status: 'Verified',
      documents: { govId: { status: 'Uploaded' }, cOfO: { status: 'Uploaded' }, surveyPlan: { status: 'Uploaded' }, deedOfAssignment: { status: 'Uploaded' } },
      registryComparison: { registryReference: 'ABJ/2025/03210', registeredOwner: 'Ngozi Eze', plotSize: '420 sqm' },
      officerChecks: { identityConfirmed: true, titleMatchesRegistry: true, surveyMatchesLocation: true, noDisputeFound: true },
      officerRemarks: 'All documents verified against the Abuja Geographic Information System.',
    });

    await Negotiation.create({
      property: verifiedDuplex._id, customer: customer._id, salesRepName: 'Ibrahim Musa', offeredPrice: 120000000,
      messages: [
        { senderRole: 'Customer', senderName: 'Amaka Obi', text: 'My offer is ?120,000,000.' },
        { senderRole: 'Sales Rep', senderName: 'Ibrahim Musa', text: 'Thank you. The owner can come down to ?137,750,000. Shall we proceed?' },
      ],
    });

    await Review.insertMany([
      { customerName: 'Kemi A.', propertyLabel: 'House, Lekki', rating: 5, comment: 'Documents were verified and the inspection went smoothly.', sellerReply: '' },
      { customerName: 'Daniel O.', propertyLabel: 'Land, Epe', rating: 4, comment: 'Fair price, but the document check took a day.', sellerReply: 'Thank you. We are working with the Lands Registry to make checks even faster.' },
      { customerName: 'Sade B.', propertyLabel: '3-Bed Flat, Yaba', rating: 3, comment: 'The flat was clean and verified, inspection was right on schedule.', sellerReply: '' },
    ]);

    console.log('Seed completed successfully!');
    process.exit();
  } catch (err) { console.error(err); process.exit(1); }
};
seedData();

