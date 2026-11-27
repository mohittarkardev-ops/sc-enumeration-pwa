import Dexie from 'dexie';

export const db = new Dexie('CensusEnumerationDB');

db.version(1).stores({
  settings: 'id',
  households: 'local_id, village_section, building_no, census_house_no, household_no, sync_status, status, created_at',
  members: 'local_id, household_local_id, serial_no, sync_status, created_at'
});

// Version 2: Add compound index for fast sorted member lookups, updated_at index, and auto-draft recovery store
db.version(2).stores({
  settings: 'id',
  households: 'local_id, village_section, building_no, census_house_no, household_no, sync_status, status, created_at, updated_at',
  members: 'local_id, household_local_id, [household_local_id+serial_no], serial_no, sync_status, created_at, updated_at',
  drafts: 'id'
});

/**
 * Notify UI listeners (Header pending count, HouseholdListView, RegisterBookView)
 * immediately whenever local IndexedDB records change.
 */
export const notifyDataUpdated = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('census_data_updated'));
  }
};

/**
 * Request persistent storage permission from the browser so mobile OS
 * will not evict IndexedDB survey records under storage pressure.
 */
export const requestPersistentStorage = async () => {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.persist) {
      const alreadyPersisted = await navigator.storage.persisted();
      if (!alreadyPersisted) {
        await navigator.storage.persist();
      }
    }
  } catch (err) {
    console.warn('Persistent storage notice:', err);
  }
};

// Default initial settings configured for Mathura, UP with customizable dynamic sections
export const initDefaultSettings = async () => {
  const current = await db.settings.get('active_settings');
  if (!current) {
    const defaultSettings = {
      id: 'active_settings',
      enumerator_id: 'ENUM-001',
      enumerator_name: 'प्रगणक',
      state_name: 'उत्तर प्रदेश (Uttar Pradesh)',
      district_name: 'मथुरा (Mathura)',
      tehsil_block: 'मथुरा (Mathura)',
      ward_village_name: '',
      village_code: '',
      enumeration_block_no: '001',
      active_section: '1',
      sections: [
        { id: '1', name: 'सेक्शन 1' },
        { id: '2', name: 'सेक्शन 2' },
        { id: '3', name: 'सेक्शन 3' }
      ],
      last_building_no: '001',
      last_census_house_no: '001',
      last_household_no: '001',
      register_share_slug: 'panjika-mathura'
    };
    await db.settings.put(defaultSettings);
    return defaultSettings;
  }

  // Ensure sections array & register_share_slug exist for legacy records
  let needsUpdate = false;
  if (!current.sections || !Array.isArray(current.sections) || current.sections.length === 0) {
    current.sections = [
      { id: '1', name: 'सेक्शन 1' },
      { id: '2', name: 'सेक्शन 2' },
      { id: '3', name: 'सेक्शन 3' }
    ];
    needsUpdate = true;
  }

  if (!current.register_share_slug) {
    current.register_share_slug = 'panjika-mathura';
    needsUpdate = true;
  }

  if (needsUpdate) {
    await db.settings.put(current);
  }

  return current;
};
