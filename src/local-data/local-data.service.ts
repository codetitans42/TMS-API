import { Injectable } from "@nestjs/common";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export interface LocalPackageRecord {
  id: number;
  code: string;
  title: string;
  destination: string;
  duration: string;
  type: string;
  description: string | null;
  price: number | null;
  priceAdult: number | null;
  priceChild: number | null;
  groupMin: number | null;
  groupMax: number | null;
  seasonStartMonth: number | null;
  seasonEndMonth: number | null;
  inclusions: string[];
  exclusions: string[];
  addOns: Record<string, unknown>[];
  coverImageUrl: string | null;
  privacyPolicyUrl: string | null;
  termsAndConditionsUrl: string | null;
  status: string;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LocalLeadRecord {
  id: number;
  name: string;
  email: string;
  phone: string;
  destination: string;
  travelType: string;
  travelDate: string;
  duration: string | null;
  travelers: number;
  budget: string;
  leadSource: string;
  notes: string | null;
  status: string;
  assignedTo: number | null;
  assignedName: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LocalBookingRecord {
  id: number;
  slNo: string;
  guestName: string;
  phone: string;
  email: string;
  location: string;
  destination: string;
  members: number;
  nationality: string;
  idTypes: string[];
  country: string;
  startDate: string;
  endDate: string;
  budget: string;
  paymentMode: string;
  status: string;
  leadId: number | null;
  packageId: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface LocalItineraryEventRecord {
  id: number;
  dayId: number;
  eventType: string;
  subtype: string;
  name: string;
  description: string | null;
  location: string | null;
  eventTime: string | null;
  price: string | null;
  bookedThrough: string | null;
  confirmation: string | null;
  carrier: string | null;
  amenities: string[];
  imageUrl: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface LocalItineraryDayRecord {
  id: number;
  itineraryId: number;
  dayNumber: number;
  label: string;
  sublabel: string;
  date: string | null;
  createdAt: string;
  updatedAt: string;
  events: LocalItineraryEventRecord[];
}

export interface LocalItineraryRecord {
  id: number;
  title: string;
  destination: string;
  duration: string;
  dateRange: string;
  idealFor: string;
  category: string;
  startDate: string | null;
  endDate: string | null;
  status: string;
  bookingId: number | null;
  leadId: number | null;
  createdBy: number | null;
  createdAt: string;
  updatedAt: string;
  days: LocalItineraryDayRecord[];
}

export interface LocalDataState {
  counters: {
    packageId: number;
    leadId: number;
    bookingId: number;
    itineraryId: number;
    itineraryDayId: number;
    itineraryEventId: number;
  };
  packages: LocalPackageRecord[];
  leads: LocalLeadRecord[];
  bookings: LocalBookingRecord[];
  itineraries: LocalItineraryRecord[];
}

@Injectable()
export class LocalDataService {
  private readonly storagePath = path.join(
    process.cwd(),
    ".local",
    "tms-api-data.json"
  );

  async read(): Promise<LocalDataState> {
    return this.loadState();
  }

  async mutate<T>(
    mutator: (state: LocalDataState) => Promise<T> | T
  ): Promise<T> {
    const state = await this.loadState();
    const result = await mutator(state);
    await this.saveState(state);
    return result;
  }

  private async loadState(): Promise<LocalDataState> {
    try {
      const content = await readFile(this.storagePath, "utf-8");
      return JSON.parse(content) as LocalDataState;
    } catch {
      const state = this.createSeedState();
      await this.saveState(state);
      return state;
    }
  }

  private async saveState(state: LocalDataState): Promise<void> {
    await mkdir(path.dirname(this.storagePath), { recursive: true });
    await writeFile(this.storagePath, JSON.stringify(state, null, 2), "utf-8");
  }

  private createSeedState(): LocalDataState {
    const now = new Date().toISOString();

    return {
      counters: {
        packageId: 3,
        leadId: 2,
        bookingId: 2,
        itineraryId: 1,
        itineraryDayId: 2,
        itineraryEventId: 2
      },
      packages: [
        {
          id: 1,
          code: "PKG-1001",
          title: "Iceland Northern Lights",
          destination: "Iceland",
          duration: "8D / 7N",
          type: "INTERNATIONAL",
          description: "Winter itinerary",
          price: 148000,
          priceAdult: 148000,
          priceChild: 92000,
          groupMin: 2,
          groupMax: 10,
          seasonStartMonth: 10,
          seasonEndMonth: 3,
          inclusions: ["Hotel stay", "Breakfast"],
          exclusions: ["Visa"],
          addOns: [{ service: "Blue Lagoon", price: 12000 }],
          coverImageUrl: null,
          privacyPolicyUrl: null,
          termsAndConditionsUrl: null,
          status: "ACTIVE",
          deletedAt: null,
          createdAt: now,
          updatedAt: now
        },
        {
          id: 2,
          code: "PKG-1002",
          title: "Goa Beach Escape",
          destination: "Goa",
          duration: "4D / 3N",
          type: "DOMESTIC",
          description: "Short leisure getaway",
          price: 24000,
          priceAdult: 24000,
          priceChild: 12500,
          groupMin: 2,
          groupMax: 8,
          seasonStartMonth: 9,
          seasonEndMonth: 2,
          inclusions: ["Resort stay"],
          exclusions: ["Flights"],
          addOns: [{ service: "Scuba diving", price: 3500 }],
          coverImageUrl: null,
          privacyPolicyUrl: null,
          termsAndConditionsUrl: null,
          status: "DRAFT",
          deletedAt: null,
          createdAt: now,
          updatedAt: now
        },
        {
          id: 3,
          code: "PKG-1003",
          title: "Dubai City Break",
          destination: "Dubai",
          duration: "5D / 4N",
          type: "INTERNATIONAL",
          description: "City highlights",
          price: 68000,
          priceAdult: 68000,
          priceChild: 42000,
          groupMin: 2,
          groupMax: 12,
          seasonStartMonth: 11,
          seasonEndMonth: 2,
          inclusions: ["Hotel stay", "Breakfast"],
          exclusions: ["Tourism tax"],
          addOns: [{ service: "Desert safari", price: 4500 }],
          coverImageUrl: null,
          privacyPolicyUrl: null,
          termsAndConditionsUrl: null,
          status: "ACTIVE",
          deletedAt: null,
          createdAt: now,
          updatedAt: now
        }
      ],
      leads: [
        {
          id: 1,
          name: "Aarav Sharma",
          email: "aarav@example.com",
          phone: "9876543210",
          destination: "Iceland",
          travelType: "International",
          travelDate: now,
          duration: "8 days",
          travelers: 2,
          budget: "150000",
          leadSource: "Website",
          notes: "Interested in winter departures",
          status: "NEW",
          assignedTo: null,
          assignedName: null,
          createdAt: now,
          updatedAt: now
        },
        {
          id: 2,
          name: "Meera Nair",
          email: "meera@example.com",
          phone: "9988776655",
          destination: "Goa",
          travelType: "Domestic",
          travelDate: now,
          duration: "4 days",
          travelers: 4,
          budget: "50000",
          leadSource: "Instagram",
          notes: null,
          status: "IN_PROGRESS",
          assignedTo: 7,
          assignedName: "Riya",
          createdAt: now,
          updatedAt: now
        }
      ],
      bookings: [
        {
          id: 1,
          slNo: "BKG-1001",
          guestName: "Aarav Sharma",
          phone: "9876543210",
          email: "aarav@example.com",
          location: "Bengaluru",
          destination: "Iceland",
          members: 2,
          nationality: "INDIAN",
          idTypes: ["Passport"],
          country: "India",
          startDate: now,
          endDate: now,
          budget: "150000",
          paymentMode: "Card",
          status: "Active",
          leadId: 1,
          packageId: 1,
          createdAt: now,
          updatedAt: now
        },
        {
          id: 2,
          slNo: "BKG-1002",
          guestName: "Meera Nair",
          phone: "9988776655",
          email: "meera@example.com",
          location: "Chennai",
          destination: "Goa",
          members: 4,
          nationality: "INDIAN",
          idTypes: ["Aadhaar"],
          country: "India",
          startDate: now,
          endDate: now,
          budget: "50000",
          paymentMode: "UPI",
          status: "Confirmed",
          leadId: 2,
          packageId: 2,
          createdAt: now,
          updatedAt: now
        }
      ],
      itineraries: [
        {
          id: 1,
          title: "Iceland Discovery",
          destination: "Iceland",
          duration: "5 Days / 4 Nights",
          dateRange: "10 Apr - 14 Apr",
          idealFor: "Couples",
          category: "International",
          startDate: now,
          endDate: now,
          status: "DRAFT",
          bookingId: 1,
          leadId: 1,
          createdBy: 1,
          createdAt: now,
          updatedAt: now,
          days: [
            {
              id: 1,
              itineraryId: 1,
              dayNumber: 1,
              label: "Arrival",
              sublabel: "Airport pickup and hotel check-in",
              date: now,
              createdAt: now,
              updatedAt: now,
              events: [
                {
                  id: 1,
                  dayId: 1,
                  eventType: "Transfer",
                  subtype: "Airport",
                  name: "Airport pickup",
                  description: "Private transfer to hotel",
                  location: "Keflavik",
                  eventTime: "09:00",
                  price: null,
                  bookedThrough: "GuestHives",
                  confirmation: null,
                  carrier: null,
                  amenities: ["Meet and greet"],
                  imageUrl: null,
                  sortOrder: 0,
                  createdAt: now,
                  updatedAt: now
                }
              ]
            },
            {
              id: 2,
              itineraryId: 1,
              dayNumber: 2,
              label: "Golden Circle",
              sublabel: "Full day sightseeing",
              date: now,
              createdAt: now,
              updatedAt: now,
              events: [
                {
                  id: 2,
                  dayId: 2,
                  eventType: "Tour",
                  subtype: "Full day",
                  name: "Golden Circle tour",
                  description: "Thingvellir, Geysir, Gullfoss",
                  location: "Iceland",
                  eventTime: "08:00",
                  price: null,
                  bookedThrough: "GuestHives",
                  confirmation: "CONF-1001",
                  carrier: null,
                  amenities: ["Guide", "Coach"],
                  imageUrl: null,
                  sortOrder: 0,
                  createdAt: now,
                  updatedAt: now
                }
              ]
            }
          ]
        }
      ]
    };
  }
}
