import { writable } from 'svelte/store';
import { uid, todayISO } from './utils.js';

const STORAGE_KEY = 'pm-central-data-v1';

const demoProjectId = uid('project');
const demoShootDayId = uid('shoot');

const initialData = {
  meta: {
    updatedAt: new Date().toISOString()
  },
  settings: {
    ownerName: 'Production Office',
    companyName: 'PM Central Demo',
    currency: 'GBP'
  },
  projects: [
    {
      id: demoProjectId,
      name: 'North Dock Commercial',
      client: 'Atlas Drinks',
      productionCompany: 'Studio Field',
      producer: 'Maya Trent',
      pm: 'Jordan Price',
      lineProducer: 'Sam Ellis',
      projectType: 'Commercial',
      baseLocation: 'London Docklands',
      prepStartDate: todayISO(),
      startDate: todayISO(),
      endDate: todayISO(),
      wrapDate: todayISO(),
      status: 'active shoot',
      notes: 'Demo project showing the main PM Central workflow.'
    }
  ],
  shootDays: [
    {
      id: demoShootDayId,
      projectId: demoProjectId,
      dayNumber: 'Shoot Day 1',
      date: todayISO(),
      location: 'Docklands Studio Yard',
      address: '14 East Wharf, London',
      firstCall: '06:30',
      weatherNote: 'Cloudy, light wind',
      parking: 'Unit cars at Gate B',
      accessNotes: 'Load-in via service lane.',
      riskNotes: 'Possible rain cover required after lunch.',
      cateringStatus: 'confirmed',
      transportStatus: 'pending',
      status: 'live'
    }
  ],
  crew: [
    {
      id: uid('crew'),
      projectId: demoProjectId,
      fullName: 'Alex Morgan',
      role: '1st AD',
      department: 'AD',
      phone: '+44 7700 900111',
      email: 'alex@example.com',
      emergencyContactName: 'Jamie Morgan',
      emergencyContactPhone: '+44 7700 900112',
      callTime: '06:00',
      wrapTime: '18:30',
      pickupRequired: 'No',
      travelStatus: 'booked',
      confirmationStatus: 'confirmed',
      accommodationStatus: 'not needed',
      dietaryNote: '',
      accessNote: 'Gate B wristband',
      parkingNote: '',
      notes: 'Leading floor timing.'
    },
    {
      id: uid('crew'),
      projectId: demoProjectId,
      fullName: 'Nina Patel',
      role: 'Driver',
      department: 'Transport',
      phone: '+44 7700 900113',
      email: 'nina@example.com',
      emergencyContactName: 'Raj Patel',
      emergencyContactPhone: '+44 7700 900114',
      callTime: '05:30',
      wrapTime: '19:00',
      pickupRequired: 'Yes',
      travelStatus: 'arrived',
      confirmationStatus: 'confirmed',
      accommodationStatus: 'not needed',
      dietaryNote: '',
      accessNote: '',
      parkingNote: 'Van 2',
      notes: 'Handles airport pickup backup.'
    }
  ],
  suppliers: [
    {
      id: uid('supplier'),
      projectId: demoProjectId,
      category: 'catering',
      supplierName: 'Field Kitchen Co',
      serviceDescription: 'Breakfast and lunch for 28 crew',
      contactPerson: 'Hana Bell',
      phone: '+44 7700 900115',
      email: 'hana@example.com',
      bookingStatus: 'confirmed',
      paymentStatus: 'deposit paid',
      dueDate: todayISO(),
      confirmationReference: 'FKC-118',
      costEstimate: 620,
      actualCost: 620,
      invoiceReceived: 'yes',
      invoicePaid: 'no',
      notes: 'Vegetarian count confirmed.'
    },
    {
      id: uid('supplier'),
      projectId: demoProjectId,
      category: 'transport',
      supplierName: 'Move Van Logistics',
      serviceDescription: '2 transit vans and 1 driver',
      contactPerson: 'Ibrahim Cole',
      phone: '+44 7700 900116',
      email: 'ibrahim@example.com',
      bookingStatus: 'issue',
      paymentStatus: 'pending payment',
      dueDate: todayISO(),
      confirmationReference: 'MVL-773',
      costEstimate: 540,
      actualCost: 0,
      invoiceReceived: 'no',
      invoicePaid: 'no',
      notes: 'Second van ETA not yet reconfirmed.'
    }
  ],
  tasks: [
    {
      id: uid('task'),
      projectId: demoProjectId,
      title: 'Confirm rain cover gazebo',
      description: 'Check with locations and grip.',
      taskGroup: 'shoot day',
      priority: 'urgent',
      deadlineDate: todayISO(),
      deadlineTime: '09:00',
      owner: 'Jordan Price',
      linkedShootDayId: demoShootDayId,
      linkedSupplierId: '',
      linkedCrewId: '',
      completed: false,
      completedAt: '',
      createdAt: new Date().toISOString(),
      notes: 'Weather risk note already raised.'
    },
    {
      id: uid('task'),
      projectId: demoProjectId,
      title: 'Chase second van confirmation',
      description: 'Needed before 07:15 crew move.',
      taskGroup: 'shoot day',
      priority: 'high',
      deadlineDate: todayISO(),
      deadlineTime: '06:45',
      owner: 'Jordan Price',
      linkedShootDayId: demoShootDayId,
      linkedSupplierId: '',
      linkedCrewId: '',
      completed: false,
      completedAt: '',
      createdAt: new Date().toISOString(),
      notes: ''
    }
  ],
  budgetItems: [
    {
      id: uid('budget'),
      projectId: demoProjectId,
      category: 'crew',
      lineItem: 'Day crew labour',
      estimated: 5400,
      actual: 5200,
      pending: 300,
      status: 'committed',
      notes: ''
    },
    {
      id: uid('budget'),
      projectId: demoProjectId,
      category: 'transport',
      lineItem: 'Vans and fuel',
      estimated: 400,
      actual: 540,
      pending: 0,
      status: 'needs review',
      notes: 'Over due to extra van requirement.'
    }
  ],
  changes: [
    {
      id: uid('change'),
      projectId: demoProjectId,
      shootDayId: demoShootDayId,
      timestamp: new Date().toISOString(),
      changeType: 'vehicle cancelled',
      whatChanged: 'Original van supplier reduced capacity, backup added.',
      oldValue: '1 van',
      newValue: '2 vans',
      changedBy: 'Jordan Price',
      affectedDepartment: 'Transport',
      communicated: 'yes',
      communicatedTo: 'AD, Producer',
      note: 'Monitor cost variance.'
    }
  ],
  runningNotes: [
    {
      id: uid('note'),
      projectId: demoProjectId,
      shootDayId: demoShootDayId,
      createdAt: new Date().toISOString(),
      noteType: 'issue',
      content: 'Second van running 15 mins behind original call.',
      author: 'Jordan Price'
    }
  ],
  documents: []
};

function loadData() {
  if (typeof localStorage === 'undefined') return initialData;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialData;
    return { ...initialData, ...JSON.parse(raw) };
  } catch (error) {
    console.error('Failed to load data', error);
    return initialData;
  }
}

function createAppStore() {
  const store = writable(loadData());

  store.subscribe((value) => {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        ...value,
        meta: {
          ...value.meta,
          updatedAt: new Date().toISOString()
        }
      }));
    } catch (error) {
      console.error('Failed to save data', error);
    }
  });

  return {
    subscribe: store.subscribe,
    set: store.set,
    update: store.update,
    reset: () => store.set(initialData),
    importData: (payload) => store.set(payload)
  };
}

export const appStore = createAppStore();
