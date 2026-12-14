exports.up = (pgm) => {
  pgm.createTable('departments', {
    id: 'id',
    organization_id: {
      type: 'integer',
      notNull: true,
      references: 'organizations',
    },
    // parent_id связывается вместе с organization_id (составной FK ниже),
    // чтобы отдел нельзя было вложить в отдел чужой организации даже на уровне БД
    parent_id: { type: 'integer' },
    name: { type: 'varchar(255)', notNull: true },
    comment: { type: 'text' },
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('now()') },
    updated_at: { type: 'timestamptz', notNull: true, default: pgm.func('now()') },
    deleted_at: { type: 'timestamptz' },
  });
  pgm.addConstraint('departments', 'departments_id_organization_id_unique', {
    unique: ['id', 'organization_id'],
  });
  pgm.addConstraint('departments', 'departments_parent_same_org_fkey', {
    foreignKeys: {
      columns: ['parent_id', 'organization_id'],
      references: 'departments(id, organization_id)',
    },
  });
  pgm.addConstraint('departments', 'departments_parent_not_self_check', {
    check: 'parent_id IS NULL OR parent_id <> id',
  });
  pgm.createIndex('departments', 'organization_id');
  pgm.createIndex('departments', 'parent_id');
};

exports.down = (pgm) => {
  pgm.dropTable('departments');
};
