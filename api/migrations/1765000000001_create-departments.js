exports.up = (pgm) => {
  pgm.createTable('departments', {
    id: 'id',
    organization_id: {
      type: 'integer',
      notNull: true,
      references: 'organizations',
    },
    // parent_id ссылается на эту же таблицу, так получается вложенность отделов
    parent_id: { type: 'integer', references: 'departments' },
    name: { type: 'varchar(255)', notNull: true },
    comment: { type: 'text' },
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('now()') },
    updated_at: { type: 'timestamptz', notNull: true, default: pgm.func('now()') },
    deleted_at: { type: 'timestamptz' },
  });
  pgm.createIndex('departments', 'organization_id');
  pgm.createIndex('departments', 'parent_id');
};

exports.down = (pgm) => {
  pgm.dropTable('departments');
};
