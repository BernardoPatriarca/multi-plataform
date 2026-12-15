import { addIcons } from 'ionicons';
import {
  addOutline, alertCircleOutline, arrowBackOutline, barChartOutline, barcodeOutline, calendarOutline,
  cameraOutline, checkmarkCircleOutline, checkmarkOutline, chevronBackOutline, chevronDownOutline,
  chevronForwardOutline, closeOutline, cloudOfflineOutline, createOutline, cubeOutline, documentTextOutline,
  ellipsisHorizontal, eyeOffOutline, eyeOutline, filterOutline, flashlightOutline, flashOutline, homeOutline,
  imageOutline, informationCircleOutline, keypadOutline, listOutline, lockClosedOutline, logOutOutline,
  mailOutline, menuOutline, moonOutline, notificationsOutline, peopleOutline, personAddOutline, personOutline,
  pricetagOutline, refreshOutline, repeatOutline, saveOutline, searchOutline, settingsOutline,
  shareOutline, sunnyOutline, swapVerticalOutline, timeOutline, trashOutline, walletOutline, warningOutline,
  phonePortraitOutline, desktopOutline, contrastOutline, downloadOutline, layersOutline, locationOutline
} from 'ionicons/icons';

const svg = (corpo: string) =>
  `data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'>${corpo}</svg>`;

/** Ícones de linha da marca que o Ionicons não tem (setas diagonais de entrada/saída e leitor). */
const PRUMO = {
  'prumo-entrada': svg(`<path d='M17 7 7 17'/><path d='M17 17H7V7'/>`),
  'prumo-saida': svg(`<path d='M7 17 17 7'/><path d='M7 7h10v10'/>`),
  'prumo-movimentar': svg(`<path d='m3 16 4 4 4-4'/><path d='M7 20V4'/><path d='m21 8-4-4-4 4'/><path d='M17 4v16'/>`),
  'prumo-escanear': svg(`<path d='M3 7V5a2 2 0 0 1 2-2h2'/><path d='M17 3h2a2 2 0 0 1 2 2v2'/><path d='M21 17v2a2 2 0 0 1-2 2h-2'/><path d='M7 21H5a2 2 0 0 1-2-2v-2'/><path d='M8 7v10'/><path d='M12 7v10'/><path d='M16 7v10'/>`),
  'prumo-exportar': svg(`<path d='M12 3v12'/><path d='m7 8 5-5 5 5'/><path d='M5 15v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4'/>`)
};

export function registrarIcones(): void {
  addIcons({
    ...PRUMO,
    addOutline, alertCircleOutline, arrowBackOutline, barChartOutline, barcodeOutline, calendarOutline,
    cameraOutline, checkmarkCircleOutline, checkmarkOutline, chevronBackOutline, chevronDownOutline,
    chevronForwardOutline, closeOutline, cloudOfflineOutline, createOutline, cubeOutline, documentTextOutline,
    ellipsisHorizontal, eyeOffOutline, eyeOutline, filterOutline, flashlightOutline, flashOutline, homeOutline,
    imageOutline, informationCircleOutline, keypadOutline, listOutline, lockClosedOutline, logOutOutline,
    mailOutline, menuOutline, moonOutline, notificationsOutline, peopleOutline, personAddOutline, personOutline,
    pricetagOutline, refreshOutline, repeatOutline, saveOutline, searchOutline, settingsOutline,
    shareOutline, sunnyOutline, swapVerticalOutline, timeOutline, trashOutline, walletOutline, warningOutline,
    phonePortraitOutline, desktopOutline, contrastOutline, downloadOutline, layersOutline, locationOutline
  });
}
