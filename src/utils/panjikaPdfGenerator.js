import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { CompactHouseholdSheet } from '../components/CompactHouseholdSheet';

/**
 * Splits household members into chunks of at most 8 members per A4 page.
 */
function chunkHouseholdMembers(members = []) {
  if (members.length === 0) return [[]];
  const chunkSize = 8;
  const chunks = [];
  for (let i = 0; i < members.length; i += chunkSize) {
    chunks.push(members.slice(i, i + chunkSize));
  }
  return chunks;
}

/**
 * Generates an official, compact Census Register Book (परिवार पंजिका) PDF.
 * Each household's complete schedule (Side A + Side B) is consolidated onto 1 A4 Landscape page.
 *
 * @param {Object} options
 * @param {Array} options.households - Array of household records to include
 * @param {Object} options.membersMap - Map of household_local_id -> array of member records
 * @param {Object} options.settings - Enumerator & location settings
 * @param {Function} [options.onProgress] - Callback (progress: { current, total, percent, statusText })
 * @param {Object} [options.cancelToken] - Object with { isCancelled: boolean }
 * @returns {Promise<{ success: boolean, totalPages: number, filename?: string, cancelled?: boolean }>}
 */
export async function generatePanjikaPdf({
  households = [],
  membersMap = {},
  settings = {},
  onProgress = null,
  cancelToken = { isCancelled: false }
}) {
  if (!households || households.length === 0) {
    throw new Error('PDF तैयार करने हेतु कम से कम एक परिवार होना आवश्यक है।');
  }

  // Pre-calculate all pages to render
  const renderQueue = [];
  for (let hIdx = 0; hIdx < households.length; hIdx++) {
    const h = households[hIdx];
    const mems = membersMap[h.local_id] || [];
    const chunks = chunkHouseholdMembers(mems);

    for (let cIdx = 0; cIdx < chunks.length; cIdx++) {
      renderQueue.push({
        household: h,
        chunkMembers: chunks[cIdx],
        allMembers: mems,
        chunkIndex: cIdx,
        totalChunks: chunks.length,
        householdIndex: hIdx + 1,
        totalHouseholds: households.length
      });
    }
  }

  const totalPages = renderQueue.length;

  // Ensure all web fonts (Noto Sans Devanagari, Hind, JetBrains Mono) are fully loaded
  if (typeof document !== 'undefined' && document.fonts) {
    try {
      await document.fonts.ready;
    } catch (_) {}
  }

  // Create isolated container placed at normal screen coordinates (0, 0)
  // Behind the progress modal (z-index 40 < modal z-index 50) so text metrics are 100% accurate!
  const hostDiv = document.createElement('div');
  hostDiv.id = 'panjika-pdf-renderer-host';
  hostDiv.style.position = 'fixed';
  hostDiv.style.left = '0px';
  hostDiv.style.top = '0px';
  hostDiv.style.width = '1360px';
  hostDiv.style.minWidth = '1360px';
  hostDiv.style.maxWidth = '1360px';
  hostDiv.style.height = 'auto';
  hostDiv.style.minHeight = '962px';
  hostDiv.style.background = '#ffffff';
  hostDiv.style.zIndex = '40';
  hostDiv.style.overflow = 'visible';
  hostDiv.style.pointerEvents = 'none';
  hostDiv.style.margin = '0';
  hostDiv.style.padding = '0';
  document.body.appendChild(hostDiv);

  const root = createRoot(hostDiv);

  // Initialize jsPDF in A4 Landscape format (297mm width × 210mm height)
  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
    compress: true
  });

  try {
    for (let pageIdx = 0; pageIdx < totalPages; pageIdx++) {
      if (cancelToken.isCancelled) {
        return { success: false, cancelled: true, totalPages };
      }

      const item = renderQueue[pageIdx];

      if (onProgress) {
        const percent = Math.round(((pageIdx + 1) / totalPages) * 100);
        onProgress({
          current: pageIdx + 1,
          total: totalPages,
          percent,
          householdName: item.household.head_name || 'परिवार',
          statusText: `पृष्ठ ${pageIdx + 1} / ${totalPages} तैयार हो रहा है (${item.household.head_name || 'परिवार'})...`
        });
      }

      // Render the compact sheet into the isolated DOM root
      await new Promise((resolve) => {
        root.render(
          React.createElement(CompactHouseholdSheet, {
            household: item.household,
            members: item.chunkMembers,
            allMembers: item.allMembers,
            settings: settings,
            chunkIndex: item.chunkIndex,
            totalChunks: item.totalChunks
          })
        );
        // Wait for React concurrent layout & web fonts stabilization
        requestAnimationFrame(() => {
          setTimeout(resolve, 200);
        });
      });

      const sheetElement = hostDiv.firstElementChild;
      if (!sheetElement) {
        throw new Error('Rendering error: compact sheet element not found in host container.');
      }

      const actualHeight = Math.max(962, sheetElement.offsetHeight || 962);

      // Capture exact pixel rendering via html2canvas (retina scale: 2 for ultra-crisp Devanagari text)
      const canvas = await html2canvas(sheetElement, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        width: 1360,
        height: actualHeight,
        windowWidth: 1360,
        windowHeight: actualHeight,
        scrollX: 0,
        scrollY: 0,
        x: 0,
        y: 0
      });

      // Convert canvas to lossless PNG for pristine typography & borders
      const imgData = canvas.toDataURL('image/png');

      if (pageIdx > 0) {
        pdf.addPage([297, 210], 'landscape');
      }

      // Fit proportionally inside A4 landscape (297mm × 210mm) without ever clipping Side B or Footer
      const pageRatio = 297 / 210;
      const sheetRatio = 1360 / actualHeight;
      let renderW = 297;
      let renderH = 210;
      let offsetX = 0;
      if (sheetRatio < pageRatio) {
        renderH = 210;
        renderW = 210 * sheetRatio;
        offsetX = (297 - renderW) / 2;
      } else {
        renderW = 297;
        renderH = 297 / sheetRatio;
      }

      pdf.addImage(imgData, 'PNG', offsetX, 0, renderW, renderH, undefined, 'SLOW');
    }

    // Determine filename
    const villageName = (settings?.ward_village_name || households[0]?.ward_village_name || 'Panjika')
      .replace(/[^\w\u0900-\u097F]/g, '_');
    const dateFormatted = new Date().toISOString().slice(0, 10);
    const filename = `परिवार_पंजिका_${villageName}_${dateFormatted}.pdf`;

    // Trigger direct browser download
    pdf.save(filename);

    return {
      success: true,
      totalPages,
      filename
    };
  } finally {
    // Clean up DOM and React root safely
    try {
      root.unmount();
      if (document.body.contains(hostDiv)) {
        document.body.removeChild(hostDiv);
      }
    } catch (e) {
      console.warn('Cleanup notice:', e);
    }
  }
}
