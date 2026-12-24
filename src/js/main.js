/**
 * Main Bootstrap Entry Point
 * Menginisialisasi DataManager (Firebase Firestore), UIController, CartController, dan AdminController,
 * serta menghubungkan reaktivitas state secara real-time.
 */

import { DataManager } from './dataManager.js';
import { UIController } from './uiController.js';
import { CartController } from './cartController.js';
import { AdminController } from './adminController.js';

function bootstrapApp() {
  const dataManager = new DataManager();
  const uiController = new UIController(dataManager);
  const cartController = new CartController(dataManager, uiController);
  const adminController = new AdminController(dataManager, uiController);

  uiController.setOnLanguageChange(() => {
    cartController.refreshLanguage();
  });

  // Sinkronisasi reaktif real-time setiap kali data Firestore, auth, tema, atau keranjang berubah
  dataManager.subscribe((snapshot) => {
    uiController.renderAll(snapshot);
    cartController.render(snapshot);
    adminController.syncFromSnapshot(snapshot);
  });

  // Render awal saat halaman pertama kali dimuat
  const initialSnapshot = dataManager.getSnapshot();
  uiController.renderAll(initialSnapshot);
  cartController.render(initialSnapshot);
  adminController.syncFromSnapshot(initialSnapshot);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrapApp);
} else {
  bootstrapApp();
}
