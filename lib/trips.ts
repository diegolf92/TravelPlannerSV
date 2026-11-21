export type ItineraryStop = {
  id: string;
  time: string;
  title: string;
  destinationId: string;
  duration: string;
  travelToNext?: string;
  coordinates: [number, number];
  localTip?: {
    author: string;
    note: string;
  };
};

export type ItineraryDay = {
  day: number;
  label: string;
  summary: string;
  stops: ItineraryStop[];
};

export type Trip = {
  id: string;
  title: string;
  dates: string;
  daysCount: number;
  stopsCount: number;
  progress: number;
  summary: string;
  image?: string;
  days: ItineraryDay[];
};

export const TRIPS: Trip[] = [
  {
    id: "surf-and-volcanoes-3d",
    title: "3 days of surf & volcanoes",
    dates: "Mar 14 – Mar 16",
    daysCount: 3,
    stopsCount: 7,
    progress: 34,
    summary:
      "Morning surf by the coast, a high-altitude crater hike, calm lake water, and Ruta de las Flores coffee.",
    image: undefined,
    days: [
      {
        day: 1,
        label: "Day 1",
        summary: "El Tunco & coastal breeze",
        stops: [
          {
            id: "stop-1-1",
            time: "07:00",
            title: "Morning paddle out at El Tunco",
            destinationId: "el-tunco",
            duration: "2 hrs",
            travelToNext: "15 min walk along the shore",
            coordinates: [13.4922, -89.3833],
            localTip: {
              author: "Andrea Rivas · Surf instructor",
              note: "Low-to-mid tide on the right gives clean long rides before mid-morning wind picks up.",
            },
          },
          {
            id: "stop-1-2",
            time: "12:30",
            title: "Grilled catch & fresh coconut by the cove",
            destinationId: "el-tunco",
            duration: "1.5 hrs",
            travelToNext: "10 min drive to El Zonte",
            coordinates: [13.4935, -89.385],
            localTip: {
              author: "Andrea Rivas · Surf instructor",
              note: "Ask for whole fried fish or grilled mahi-mahi with lime and curtido at family spots.",
            },
          },
          {
            id: "stop-1-3",
            time: "16:30",
            title: "Late afternoon sunset walk at El Zonte",
            destinationId: "el-zonte",
            duration: "1.5 hrs",
            coordinates: [13.4975, -89.4356],
            localTip: {
              author: "Diego Castaneda · Local surfer",
              note: "Watch the tide line and keep a respectful distance from strong river-mouth currents.",
            },
          },
        ],
      },
      {
        day: 2,
        label: "Day 2",
        summary: "Santa Ana Volcano & Lake Coatepeque",
        stops: [
          {
            id: "stop-2-1",
            time: "07:15",
            title: "Summit trail at Santa Ana Volcano",
            destinationId: "santa-ana-volcano",
            duration: "4 hrs",
            travelToNext: "45 min drive to Lake Coatepeque",
            coordinates: [13.8536, -89.6294],
            localTip: {
              author: "Carlos Mejía · Mountain guide",
              note: "Leave before 7:30 am so you reach the crater rim before mountain clouds roll in.",
            },
          },
          {
            id: "stop-2-2",
            time: "14:00",
            title: "Lakeside lunch & boat ride on Lake Coatepeque",
            destinationId: "coatepeque-lake",
            duration: "3 hrs",
            coordinates: [13.8644, -89.5469],
            localTip: {
              author: "Mateo Escobar · Boat operator",
              note: "The water turns deep cobalt under clear afternoon sky—bring sun protection and a hat.",
            },
          },
        ],
      },
      {
        day: 3,
        label: "Day 3",
        summary: "Ruta de las Flores: Juayúa & Ataco",
        stops: [
          {
            id: "stop-3-1",
            time: "09:30",
            title: "Morning plaza & local bites in Juayúa",
            destinationId: "juayua",
            duration: "2.5 hrs",
            travelToNext: "30 min drive along Ruta de las Flores",
            coordinates: [13.8419, -89.7478],
            localTip: {
              author: "Sofía Hernández · Market cook",
              note: "Try pupusas revueltas and fresh corn atole early before the midday crowd arrives.",
            },
          },
          {
            id: "stop-3-2",
            time: "14:00",
            title: "Highland coffee tasting & murals in Ataco",
            destinationId: "ataco",
            duration: "3 hrs",
            coordinates: [13.8719, -89.8489],
            localTip: {
              author: "Don Ramiro Tobar · Coffee grower",
              note: "Take a light sweater—temperatures in Ataco drop noticeably after 4:30 pm.",
            },
          },
        ],
      },
    ],
  },
  {
    id: "highlands-and-coffee-2d",
    title: "Highlands, crater & coffee route",
    dates: "Apr 04 – Apr 05",
    daysCount: 2,
    stopsCount: 4,
    progress: 100,
    summary:
      "Cool mountain air, volcanic viewpoints, traditional towns, and small-batch coffee growers.",
    image: undefined,
    days: [
      {
        day: 1,
        label: "Day 1",
        summary: "Santa Ana & Lake Coatepeque",
        stops: [
          {
            id: "stop-h-1",
            time: "07:30",
            title: "Morning hike at Santa Ana Volcano",
            destinationId: "santa-ana-volcano",
            duration: "4 hrs",
            travelToNext: "45 min drive",
            coordinates: [13.8536, -89.6294],
            localTip: {
              author: "Carlos Mejía · Mountain guide",
              note: "Pack two liters of water and start with a wind layer on.",
            },
          },
          {
            id: "stop-h-2",
            time: "13:30",
            title: "Calm afternoon by Lake Coatepeque",
            destinationId: "coatepeque-lake",
            duration: "3 hrs",
            coordinates: [13.8644, -89.5469],
          },
        ],
      },
      {
        day: 2,
        label: "Day 2",
        summary: "Ataco & Suchitoto colonial stops",
        stops: [
          {
            id: "stop-h-3",
            time: "09:00",
            title: "Coffee finca walk in Concepción de Ataco",
            destinationId: "ataco",
            duration: "3 hrs",
            travelToNext: "2 hrs cross-country drive",
            coordinates: [13.8719, -89.8489],
            localTip: {
              author: "Don Ramiro Tobar · Coffee grower",
              note: "Ask how the cherries are sun-dried on raised beds.",
            },
          },
          {
            id: "stop-h-4",
            time: "15:00",
            title: "Cobblestone streets & indigo craft in Suchitoto",
            destinationId: "suchitoto",
            duration: "2.5 hrs",
            coordinates: [13.9394, -89.0272],
          },
        ],
      },
    ],
  },
];
