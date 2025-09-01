const express = require('express');
const { body, validationResult } = require('express-validator');
const Employee = require('../models/Employee');
const { headAuth } = require('../middleware/auth');

const router = express.Router();

// @route   POST /api/employees
// @desc    Add a new employee (Head of Department only)
// @access  Private (Head)
router.post('/', [
  headAuth,
  body('name', 'Name is required').not().isEmpty(),
  body('email', 'Please include a valid email').isEmail(),
  body('phone', 'Phone number is required').not().isEmpty(),
  body('empId', 'Employee ID is required').not().isEmpty()
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { name, email, phone, empId } = req.body;

  try {
    // Check if employee already exists
    let employee = await Employee.findOne({ 
      $or: [{ email }, { empId }] 
    });
    
    if (employee) {
      return res.status(400).json({ 
        message: 'Employee with this email or Employee ID already exists' 
      });
    }

    // Create new employee
    employee = new Employee({
      name,
      email,
      phone,
      empId,
      department: req.user.department,
      addedBy: req.user.id
    });

    await employee.save();

    res.json(employee);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET /api/employees/:id
// @desc    Get employee by ID
// @access  Private (Head)
router.get('/:id', headAuth, async (req, res) => {
  try {
    const employee = await Employee.findOne({
      _id: req.params.id,
      department: req.user.department
    });

    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    res.json(employee);
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Employee not found' });
    }
    res.status(500).send('Server error');
  }
});

// @route   PUT /api/employees/:id
// @desc    Update employee
// @access  Private (Head)
router.put('/:id', [
  headAuth,
  body('name', 'Name is required').not().isEmpty(),
  body('email', 'Please include a valid email').isEmail(),
  body('phone', 'Phone number is required').not().isEmpty()
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { name, email, phone } = req.body;

  try {
    let employee = await Employee.findOne({
      _id: req.params.id,
      department: req.user.department
    });

    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    // Check if email is already taken by another employee
    const existingEmployee = await Employee.findOne({
      email,
      _id: { $ne: req.params.id }
    });

    if (existingEmployee) {
      return res.status(400).json({ message: 'Email is already taken' });
    }

    employee.name = name;
    employee.email = email;
    employee.phone = phone;

    await employee.save();

    res.json(employee);
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Employee not found' });
    }
    res.status(500).send('Server error');
  }
});

// @route   DELETE /api/employees/:id
// @desc    Delete employee
// @access  Private (Head)
router.delete('/:id', headAuth, async (req, res) => {
  try {
    const employee = await Employee.findOne({
      _id: req.params.id,
      department: req.user.department
    });

    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    await employee.remove();

    res.json({ message: 'Employee removed' });
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Employee not found' });
    }
    res.status(500).send('Server error');
  }
});

module.exports = router;
