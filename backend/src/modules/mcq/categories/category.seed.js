const Category = require('./Category');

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
    name: 'General Knowledge',
    slug: 'general-knowledge',
    children: [
      ['Pakistan Studies', 'pakistan-studies'],
      ['World Knowledge', 'world-knowledge'],
      ['Current Affairs', 'current-affairs'],
      ['Islamic Studies', 'islamic-studies'],
      ['Everyday Science', 'everyday-science']
    ]
  },
  {
    name: 'Academic',
    slug: 'academic',
    children: [
      ['English', 'english'],
      ['Mathematics', 'mathematics'],
      ['Physics', 'physics'],
      ['Chemistry', 'chemistry']
    ]
  }
];

// Safe to run any number of times: only creates what is missing.
async function seedCategories() {
  let created = 0;

  for (const [index, item] of DEFAULT_CATEGORIES.entries()) {
    let parent = await Category.findOne({ slug: item.slug, parent: null });
    if (!parent) {
      parent = await Category.create({ name: item.name, slug: item.slug, sortOrder: index });
      created += 1;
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
