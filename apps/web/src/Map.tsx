import { ActionIcon } from "@mantine/core";
import { IconCircleFilled, IconCurrentLocation } from "@tabler/icons-react";
import * as L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import { MapBottomSheet } from "./MapBottomSheet";
import { createMapMarkerIcon } from "./mapMarkers";
import { useStore } from "./store";

export function Map() {
  const ref = useRef<HTMLDivElement>(null);
  const {
    setQueryCoord,
    setSelectedSchool,
    setSelectedFacility,
    viewportSchools,
    nearbyFacilities,
    queryViewportSchools,
    petitionReasons,
    petitionChecklist,
    queryCoord,
  } = useStore();
  const [map, setMap] = useState<L.Map | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [isUsingLocation, setIsUsingLocation] = useState(false);
  const currentLocationMarker = useRef<L.Marker | null>(null);

  // Setup leaflet 2.0 (class based api) manually.
  // Tried using react-leaflet but that does not work with the current preact
  // version (preact is missing react v19 `use` hook) and I didn't want to
  // switch back to react.
  useEffect(() => {
    if (!ref.current) {
      return;
    }

    const div = ref.current;
    const map = new L.Map(div);

    map.setView(
      // markers for the demo query
      [51.063, 13.7612],
      // adfc dd
      // [51.063623, 13.751474]
      18,
    );

    // default zoom control position interferes with AppShell Burger button
    map.removeControl(map.zoomControl);

    function handleClick(event: L.LeafletMouseEvent) {
      const position = event.latlng;

      setQueryCoord({
        lat: position.lat,
        lng: position.lng,
      });
    }

    map.on("click", handleClick);

    // Add viewport change listener
    function handleMoveEnd() {
      const bounds = map.getBounds();
      const sw = bounds.getSouthWest();
      const ne = bounds.getNorthEast();
      const boundsSize = map.distance(sw, ne);

      queryViewportSchools(
        {
          southWest: { lat: sw.lat, lng: sw.lng },
          northEast: { lat: ne.lat, lng: ne.lng },
        },
        boundsSize,
      );
    }

    map.on("moveend", handleMoveEnd);

    // Initial trigger
    handleMoveEnd();

    new L.TileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution:
        '&copy; <a href="http://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);

    setMap(map);

    return () => {
      currentLocationMarker.current?.remove();
      currentLocationMarker.current = null;
      setMap(null);
      map.remove();
    };
  }, [ref, setQueryCoord, queryViewportSchools]);

  // school markers from spatial index
  useEffect(() => {
    if (!map) {
      return;
    }

    if (
      (!petitionReasons.includes("general_school") &&
        !petitionReasons.includes("special_school") &&
        !petitionReasons.includes("school_way")) ||
      !petitionChecklist.isTempo50
    ) {
      return;
    }

    const markersOfSchools = viewportSchools.map((school) => {
      const marker = new L.Marker([school.lat, school.lng], {
        icon: createMapMarkerIcon(),
        title: school.name,
      }).addTo(map);

      // Add click handler to select school
      marker.on("click", () => {
        setSelectedSchool(school);
      });

      return marker;
    });

    return () => {
      markersOfSchools.forEach((m) => m.remove());
    };
  }, [
    map,
    viewportSchools,
    setSelectedSchool,
    petitionReasons,
    petitionChecklist.isTempo50,
  ]);

  // markers for named facilities found by Overpass
  useEffect(() => {
    if (!map || !petitionChecklist.isTempo50) {
      return;
    }

    const markersOfFacilities = nearbyFacilities.map((facility) => {
      const marker = new L.Marker(
        [facility.position.lat, facility.position.lng],
        {
          icon: createMapMarkerIcon(),
          title: facility.name,
        },
      ).addTo(map);

      marker.on("click", () => {
        setSelectedFacility(facility);
      });

      return marker;
    });

    return () => {
      markersOfFacilities.forEach((marker) => marker.remove());
    };
  }, [map, nearbyFacilities, setSelectedFacility, petitionChecklist.isTempo50]);

  // Show the coordinate currently used for the petition.
  useEffect(() => {
    if (!map || !queryCoord) return;

    const blueCircleIcon = new L.DivIcon({
      className: "petition-location-marker",
      html: '<div style="width: 18px; height: 18px; background-color: #228be6; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.55);"></div>',
      iconSize: [24, 24],
      iconAnchor: [12, 12],
    });

    const petitionMarker = new L.Marker([queryCoord.lat, queryCoord.lng], {
      icon: blueCircleIcon,
      title: "Antragsstandort",
    }).addTo(map);

    return () => {
      petitionMarker.remove();
    };
  }, [map, queryCoord]);

  const locateUser = (
    onLocated: (latLng: L.LatLng) => void,
    setLoading: (loading: boolean) => void,
  ) => {
    if (!map) return;
    const leafletMap = map;

    setLoading(true);

    if (!navigator.geolocation) {
      console.error("Geolocation not supported");
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        const latLng = new L.LatLng(lat, lng);

        leafletMap.setView(latLng, leafletMap.getZoom());
        onLocated(latLng);
        setLoading(false);
      },
      (error) => {
        console.error("Error getting location:", error.message);
        setLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      },
    );
  };

  const showUserLocation = () => {
    if (!map) return;
    const leafletMap = map;

    locateUser((latLng) => {
      if (currentLocationMarker.current) {
        currentLocationMarker.current.setLatLng(latLng);
      } else {
        const currentLocationIcon = new L.DivIcon({
          className: "current-location-marker",
          html: '<div style="width: 18px; height: 18px; background-color: #20c997; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.55);"></div>',
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        });

        currentLocationMarker.current = new L.Marker(latLng, {
          icon: currentLocationIcon,
          title: "Mein aktueller Standort",
        }).addTo(leafletMap);
      }
    }, setIsLocating);
  };

  const useUserLocationForWorkflow = () => {
    locateUser((latLng) => {
      setQueryCoord({
        lat: latLng.lat,
        lng: latLng.lng,
      });
    }, setIsUsingLocation);
  };

  // min height of the bottom collapse
  const bottomHeight = "42px";

  return (
    <div>
      {/* Leaflet map */}
      <div
        ref={ref}
        style={{
          // exactly above the bottom collapse so the maps attribution is visible
          height: `calc(100dvh - ${bottomHeight})`,
          zIndex: "var(--mantine-z-index-app)",
        }}
      />

      {/* bottom panel collapse */}
      <div
        style={{
          position: "relative",
          height: bottomHeight,
        }}
      >
        <MapBottomSheet
          MapControlButton={
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.5rem",
              }}
            >
              <ActionIcon
                size="xl"
                variant="white"
                color="green"
                onClick={showUserLocation}
                style={{
                  boxShadow: "0 2px 8px rgba(0,0,0,0.3)",
                }}
                title="Aktuellen Standort in der Karte anzeigen"
                aria-label="Aktuellen Standort in der Karte anzeigen"
                loading={isLocating}
              >
                <IconCurrentLocation />
              </ActionIcon>
              <ActionIcon
                size="xl"
                variant="white"
                color="blue"
                onClick={useUserLocationForWorkflow}
                style={{
                  boxShadow: "0 2px 8px rgba(0,0,0,0.3)",
                }}
                title="Aktuellen Standort für den Antrag nutzen"
                aria-label="Aktuellen Standort für den Antrag nutzen"
                loading={isUsingLocation}
              >
                <IconCircleFilled />
              </ActionIcon>
            </div>
          }
        />
      </div>
    </div>
  );
}
