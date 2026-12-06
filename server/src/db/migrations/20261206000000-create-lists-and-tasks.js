// Lists and their tasks. The constraints here enforce the data rules;
// the service turns a broken one into a clear API error.

export async function up(queryInterface, Sequelize) {
  await queryInterface.createTable('lists', {
    id: { type: Sequelize.INTEGER, autoIncrement: true, primaryKey: true, allowNull: false },
    name: { type: Sequelize.STRING(100), allowNull: false },
    created_at: { type: Sequelize.DATE, allowNull: false },
  });
  await queryInterface.addIndex('lists', ['name'], { unique: true, name: 'lists_name_unique' });

  await queryInterface.createTable('tasks', {
    id: { type: Sequelize.INTEGER, autoIncrement: true, primaryKey: true, allowNull: false },
    list_id: {
      type: Sequelize.INTEGER,
      allowNull: false,
      references: { model: 'lists', key: 'id' },
      // Deleting a list deletes its tasks.
      onDelete: 'CASCADE',
    },
    name: { type: Sequelize.STRING(100), allowNull: false },
    description: { type: Sequelize.STRING(500), allowNull: false },
    due_date: { type: Sequelize.DATEONLY, allowNull: false },
    priority: { type: Sequelize.ENUM('High', 'Medium', 'Low'), allowNull: false },
    completed: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
    created_at: { type: Sequelize.DATE, allowNull: false },
    updated_at: { type: Sequelize.DATE, allowNull: false },
  });
  // Task names are unique within their list.
  await queryInterface.addIndex('tasks', ['list_id', 'name'], {
    unique: true,
    name: 'tasks_list_id_name_unique',
  });
}

export async function down(queryInterface) {
  await queryInterface.dropTable('tasks');
  await queryInterface.dropTable('lists');
}
