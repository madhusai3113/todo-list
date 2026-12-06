import { defineList } from './List.js';
import { defineTask } from './Task.js';

// Defines the models and how they relate. The tables themselves come from
// the migrations in db/migrations, never from sequelize.sync().
export function initModels(sequelize) {
  const List = defineList(sequelize);
  const Task = defineTask(sequelize);

  // Adds listId to Task (stored as list_id). Deleting a list's tasks with
  // it is done by the foreign key in the migration (ON DELETE CASCADE).
  List.hasMany(Task, { as: 'tasks', foreignKey: 'listId' });
  Task.belongsTo(List, { foreignKey: 'listId' });

  return { List, Task };
}
