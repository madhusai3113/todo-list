import { createRouter, createWebHistory } from 'vue-router';
import TodoListsPage from '../views/TodoListsPage.vue';
import TaskListPage from '../views/TaskListPage.vue';
import NotFound from '../views/NotFound.vue';

const routes = [
  { path: '/', name: 'todo-lists', component: TodoListsPage },
  // The brief's README sends reviewers to /todos, so it must not 404.
  { path: '/todos', redirect: '/' },
  // props: true passes :listId to the page as a prop.
  { path: '/lists/:listId', name: 'task-list', component: TaskListPage, props: true },
  { path: '/:pathMatch(.*)*', name: 'not-found', component: NotFound },
];

// Tests pass a memory history, the browser uses the real URL.
export function createAppRouter(history = createWebHistory()) {
  return createRouter({ history, routes });
}
