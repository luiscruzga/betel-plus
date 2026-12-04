// Punto de entrada: la app (expo-router) y, en Android, el manejador del widget de pantalla de inicio, que debe
// registrarse fuera del árbol de React para que el sistema pueda dibujarlo con la app cerrada.
import 'expo-router/entry';
import './src/widget/register';
// La tarea de sondeo también debe definirse aquí: cuando Android la despierta con la app cerrada no se monta ninguna
// pantalla, así que un import solo desde _layout podría no ejecutarse y la tarea quedaría sin definir.
import './src/services/background';
