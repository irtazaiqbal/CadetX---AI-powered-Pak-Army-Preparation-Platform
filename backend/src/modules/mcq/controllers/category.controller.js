const mongoose = require('mongoose');
const Category = require('../models/Category');

async function getCategories(req, res, next) {
  try {
    const categories = await Category.find({ isActive: true })
      .sort({ sortOrder: 1, name: 1 })
      .lean();

    const parents = categories.filter(item => !item.parent);
    const result = parents.map(parent => ({
      ...parent,
      children: categories.filter(child => String(child.parent) === String(parent._id))
    }));

    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function createCategory(req, res, next) {
  try {
    const { name, slug, parent, description } = req.body;

    if (!name?.trim() || !slug?.trim()) {
      return res.status(400).json({ message: 'Name and slug are required.' });
    }

    if (parent) {
      if (!mongoose.isValidObjectId(parent) || !(await Category.findById(parent))) {
        return res.status(400).json({ message: 'Parent category not found.' });
      }
    }

    const category = await Category.create({
      name: name.trim(),
      slug: slug.trim().toLowerCase(),
      parent: parent || null,
      description: description || ''
    });

    res.status(201).json(category);
  } catch (error) {
    next(error);
  }
}

module.exports = { getCategories, createCategory };
