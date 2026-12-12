const Category = require('../models/Category');

const DEFAULT_CATEGORIES = [
  {
    name: 'Verbal Intelligence',
    slug: 'verbal',
    children: [
      ['Analogy', 'analogy'],
      ['Number Series', 'number-series'],
      ['Coding and Decoding', 'coding-decoding'],
      ['Classification', 'classification'],
      ['Word Relationships', 'word-relationships'],
      ['Logical Reasoning', 'logical-reasoning']
    ]
  },
  {
    name: 'Non-Verbal Intelligence',
    slug: 'non-verbal',
    children: [
      ['Figure Series', 'figure-series'],
      ['Pattern Completion', 'pattern-completion'],
      ['Mirror Images', 'mirror-images'],
      ['Embedded Figures', 'embedded-figures'],
      ['Figure Classification', 'figure-classification']
    ]
  },
  {
    name: 'Academic',
    slug: 'academic',
    children: [
      ['English', 'english'],
      ['Mathematics', 'mathematics'],
      ['Physics', 'physics'],
      ['Chemistry', 'chemistry'],
      ['General Knowledge', 'general-knowledge'],
      ['Pakistan Studies', 'pakistan-studies'],
      ['World Knowledge', 'world-knowledge'],
      ['Current Affairs', 'current-affairs'],
      ['Islamic Studies', 'islamic-studies'],
      ['Everyday Science', 'everyday-science']
    ]
  }
];

// Safe to run any number of times: creates missing categories and folds legacy top-level GK under Academic.
async function seedCategories() {
  let created = 0;

  // Ensure Academic exists first so legacy top-level General Knowledge can be nested under it cleanly.
  let academicParent = await Category.findOne({ slug: 'academic', parent: null });
  if (!academicParent) {
    academicParent = await Category.create({ name: 'Academic', slug: 'academic', sortOrder: 2 });
    created += 1;
  }

  const legacyGk = await Category.findOne({ slug: 'general-knowledge', parent: null });
  if (legacyGk) {
    const existingGkChild = await Category.findOne({ slug: 'general-knowledge', parent: academicParent._id });
    if (!existingGkChild) {
      legacyGk.parent = academicParent._id;
      legacyGk.sortOrder = 4;
      await legacyGk.save();
    } else {
      // Re-parent legacy GK children under Academic so no subcategories are orphaned.
      await Category.updateMany({ parent: legacyGk._id }, { $set: { parent: academicParent._id } });
    }
  }

  for (const [index, item] of DEFAULT_CATEGORIES.entries()) {
    let parent = await Category.findOne({ slug: item.slug, parent: null });
    if (!parent) {
      parent = await Category.create({ name: item.name, slug: item.slug, sortOrder: index });
      created += 1;
    } else if (parent.sortOrder !== index) {
      parent.sortOrder = index;
      await parent.save();
    }

    for (const [childIndex, [name, slug]] of item.children.entries()) {
      const result = await Category.updateOne(
        { slug, parent: parent._id },
        { $setOnInsert: { name, slug, parent: parent._id, sortOrder: childIndex } },
        { upsert: true }
      );
      if (result.upsertedCount) created += 1;
    }
  }

  return created;
}

module.exports = { DEFAULT_CATEGORIES, seedCategories };
