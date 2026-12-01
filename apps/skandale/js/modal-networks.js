// js/modal-networks.js - Internationale netværk & tilknytninger

async function showNetworkConnections(networkName, organization = '') {
  if (typeof window.ensureAllDetailsLoaded === 'function') {
    await window.ensureAllDetailsLoaded();
  }

  const connectedPoliticians = typeof window.findPoliticiansByNetwork === 'function'
    ? window.findPoliticiansByNetwork(networkName, organization)
    : [];

  const displayName = typeof window.normalizeNetworkName === 'function'
    ? window.normalizeNetworkName(networkName, organization)
    : networkName;

  if (connectedPoliticians.length === 0) {
    alert('Ingen politikere fundet med netværket: ' + displayName);
    return;
  }

  let html = `
    <div class="fixed inset-0 bg-black/70 backdrop-blur-sm z-[200] flex items-center justify-center p-4" id="networkModal">
      <div onclick="event.target.id === 'networkModal' && closeNetworkModal()" class="bg-white dark:bg-slate-800 rounded-3xl max-w-2xl w-full shadow-2xl">
        <div class="px-8 pt-8 pb-6 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
          <div>
            <h3 class="text-2xl font-bold text-slate-900 dark:text-white">${displayName}</h3>
            <p class="text-slate-500 dark:text-slate-400">${connectedPoliticians.length} personer har været tilknyttet dette netværk</p>
          </div>
          <button onclick="closeNetworkModal()" class="text-3xl text-slate-400 hover:text-slate-600 dark:hover:text-white">×</button>
        </div>
        <div class="p-8 max-h-[70vh] overflow-y-auto">
          ${typeof window.renderNetworkProfileSection === 'function' ? window.renderNetworkProfileSection(displayName) : ''}
          <h4 class="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-3">Danske tilknytninger</h4>
          <div class="space-y-3">
  `;

  const wefRows = connectedPoliticians.filter(p => p.type && window.WEF_TYPE_LABELS && window.WEF_TYPE_LABELS[p.type]);
  if (wefRows.length && typeof window.renderWefGroupedList === 'function') {
    html += window.renderWefGroupedList(connectedPoliticians, true);
  } else {
    connectedPoliticians.forEach(p => {
      const kind = typeof window.personKindLabel === 'function' ? window.personKindLabel(p) : (p.party || '');
      const badge = typeof window.isRoyaltyPerson === 'function' && window.isRoyaltyPerson(p)
        ? '<span class="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-200">Kongehuset</span>'
        : '';
      const sources = typeof window.renderSourceLinks === 'function' ? window.renderSourceLinks(p) : '';
      html += `
        <div onclick="closeNetworkModal(); if (typeof window.showPoliticianModal === 'function') window.showPoliticianModal(${p.id});" class="flex justify-between items-start p-4 border border-slate-200 dark:border-slate-700 rounded-2xl hover:border-[#C8102E]/30 cursor-pointer">
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <div class="font-semibold text-slate-900 dark:text-white">${p.name}</div>
              ${badge}
            </div>
            <div class="text-sm text-slate-500 dark:text-slate-400">${kind}</div>
            ${sources ? `<div class="text-xs mt-2">${sources}</div>` : ''}
          </div>
          <div class="text-right text-sm ml-3 shrink-0">
            <div class="font-medium">${p.year || ''}</div>
            <div class="text-xs text-slate-500">${p.role || ''}</div>
          </div>
        </div>
      `;
    });
  }

  html += `
          </div>
        </div>
      </div>
    </div>
  `;

  const old = document.getElementById('networkModal');
  if (old) old.remove();

  document.body.insertAdjacentHTML('beforeend', html);
}

function closeNetworkModal() {
  const modal = document.getElementById('networkModal');
  if (modal) modal.remove();
}

window.showNetworkConnections = showNetworkConnections;
window.closeNetworkModal = closeNetworkModal;