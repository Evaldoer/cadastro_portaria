const express = require('express');

const authRoutes = require('./authRoutes');
const residentRoutes = require('./residentRoutes');
const visitorRoutes = require('./visitorRoutes');
const packageRoutes = require('./packageRoutes');
const dashboardRoutes = require('./dashboardRoutes');

const router = express.Router();

// Acoplamento modular dos sub-roteadores da API
router.use('/auth', authRoutes);
router.use('/residents', residentRoutes);
router.use('/visitors', visitorRoutes);
router.use('/packages', packageRoutes);
router.use('/dashboard', dashboardRoutes);

module.exports = router;
