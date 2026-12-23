// The list of minigames. To add one, write a file like snake.js and add it here.
// To remove one, delete its line. Nothing here loads until somebody plays.
export default {
  snake: () => import('./snake.js'),
  merge: () => import('./merge.js'),
  bricks: () => import('./bricks.js'),
  hop: () => import('./hop.js'),
};
