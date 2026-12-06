import { DataTypes } from 'sequelize';

export function defineTask(sequelize) {
  return sequelize.define(
    'Task',
    {
      name: { type: DataTypes.STRING(100), allowNull: false },
      description: { type: DataTypes.STRING(500), allowNull: false },
      dueDate: { type: DataTypes.DATEONLY, allowNull: false },
      priority: { type: DataTypes.ENUM('High', 'Medium', 'Low'), allowNull: false },
      completed: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    },
    {
      tableName: 'tasks',
      // dueDate is stored as due_date, listId as list_id, and so on.
      underscored: true,
    },
  );
}
