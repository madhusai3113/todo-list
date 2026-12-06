import { DataTypes } from 'sequelize';

export function defineList(sequelize) {
  return sequelize.define(
    'List',
    {
      name: { type: DataTypes.STRING(100), allowNull: false },
    },
    {
      tableName: 'lists',
      // createdAt is stored as created_at.
      underscored: true,
      // A list itself is never edited, so it has no updated_at.
      updatedAt: false,
    },
  );
}
