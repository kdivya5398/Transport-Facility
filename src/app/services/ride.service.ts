import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject } from 'rxjs';
import { Ride } from '../models/ride.model';

@Injectable({ providedIn: 'root' })
export class RideService {
  private storageKey = 'transport_rides_v1';
  private _rides$ = new BehaviorSubject<Ride[]>([]);
  rides$ = this._rides$.asObservable();
  bookedRides: Ride[] = [];

  constructor(private http: HttpClient) {
    const storedRides = localStorage.getItem('transport_rides_v1');
    this._rides$.next(storedRides ? JSON.parse(storedRides) : []);
  }

  // Load initial data
  loadInitial(): Promise<void> {
    return new Promise((resolve) => {
      const saved = localStorage.getItem(this.storageKey);
      if (saved) {
        const data: Ride[] = JSON.parse(saved).map((r: Ride) => ({
          ...r,
          vacantSeats: r.vacantSeats < 0 ? 0 : r.vacantSeats,
          bookedBy: r.bookedBy || [],
        }));
        this._rides$.next(data);
        resolve();
      } else {
        this.http.get<Ride[]>('assets/rides.json').subscribe(
          (arr) => {
            const data = arr.map((r) => ({
              ...r,
              bookedBy: [],
              vacantSeats: r.vacantSeats,
            }));
            this._rides$.next(data);
            this.persist();
            resolve();
          },
          () => resolve()
        );
      }
    });
  }

  private persist() {
    localStorage.setItem(this.storageKey, JSON.stringify(this._rides$.value));
  }

  getRides(): Ride[] {
    return this._rides$.value.map((r) => ({ ...r }));
  }

  // Add ride (vacant seats can only be set here)
  addRide(ride: Ride): { success: boolean; message?: string } {
    if (!ride.employeeId) {
      return { success: false, message: 'Employee ID required' };
    }
    if (!ride.vehicleNo || !ride.vehicleNo.trim()) {
      return { success: false, message: 'Vehicle No required' };
    }

    // Declare newTime here so it can be used everywhere
    const newTime = new Date(ride.time).getTime();

    const vehicleNoNorm = ride.vehicleNo.trim().toLowerCase();
    const ridesToday = this.getRides().filter((r) =>
      this.isSameDay(r.time, ride.time)
    );

    // Employee can add only one ride per day
    const sameDayExistsForEmployee = ridesToday.some(
      (r) => r.employeeId === ride.employeeId
    );
    if (sameDayExistsForEmployee) {
      return { success: false, message: 'Employee already added a ride today' };
    }

    // Check for same vehicle number rides
    const sameVehicleRides = ridesToday.filter(
      (r) => (r.vehicleNo || '').trim().toLowerCase() === vehicleNoNorm
    );

    if (sameVehicleRides.length > 0) {
      // Vehicle already exists, check ±1 hour
      const conflictWithin1Hr = sameVehicleRides.find((r) => {
        const existingTime = new Date(r.time).getTime();
        const diffHrs = Math.abs(newTime - existingTime) / (1000 * 60 * 60);
        return diffHrs <= 1;
      });

      if (conflictWithin1Hr) {
        return {
          success: false,
          message: `Cannot add ride: Vehicle ${ride.vehicleNo} already has a ride within ±1 hour at ${conflictWithin1Hr.time}.`,
        };
      } else {
        return {
          success: false,
          message: `Cannot add ride: Vehicle ${ride.vehicleNo} already has another ride today at ${sameVehicleRides[0].time}, even outside ±1 hour.`,
        };
      }
    }

    // Rule 4: New vehicle must fall within ±1 hour of some existing ride today
    if (ridesToday.length > 0) {
      const within1HrOfAnyRide = ridesToday.some((r) => {
        const existingTime = new Date(r.time).getTime();
        const diffHrs = Math.abs(newTime - existingTime) / (1000 * 60 * 60);
        return diffHrs <= 1;
      });

      if (!within1HrOfAnyRide) {
        return {
          success: false,
          message: `Cannot add ride: New vehicle ${ride.vehicleNo} does not fall within ±1 hour of any existing ride.`,
        };
      }
    }

    // No conflicts → add ride
    ride.rideId = 'r_' + Math.random().toString(36).slice(2, 9);
    ride.bookedBy = ride.bookedBy || [];
    ride.vacantSeats = ride.vacantSeats < 1 ? 1 : ride.vacantSeats;
    const updated = [...this.getRides(), ride];
    this._rides$.next(updated);
    this.persist();
    return { success: true };
  }

  // Booking logic (vacantSeats updated here only)
  bookRide(
    rideId: string,
    employeeId: string
  ): { success: boolean; message?: string } {
    const rides = this.getRides();
    const idx = rides.findIndex((r) => r.rideId === rideId);
    if (idx < 0) return { success: false, message: 'Ride not found' };

    const ride = rides[idx];
    if (ride.employeeId === employeeId)
      return { success: false, message: 'Cannot book your own ride' };
    if (ride.bookedBy.includes(employeeId))
      return { success: false, message: 'Already booked this ride' };
    if (ride.vacantSeats <= 0)
      return { success: false, message: 'No vacant seats left' };

    // ✅ Only here vacantSeats decreases
    ride.vacantSeats -= 1;
    ride.bookedBy.push(employeeId);
    rides[idx] = ride;
    this._rides$.next(rides);
    this.persist();

    this._rides$.next(rides);
    localStorage.setItem('transport_rides_v1', JSON.stringify(rides));

    return { success: true };
  }

  getBookedRides(): Ride[] {
    return this._rides$
      .getValue()
      .filter((r) => r.employeeId && r.employeeId.length > 0);
  }

  filterRidesForDay(day: Date): Ride[] {
    return this.getRides().filter((r) =>
      this.isSameDay(r.time, day.toISOString())
    );
  }

  getTimeMatchingRides(targetTimeIso: string): Ride[] {
    const target = new Date(targetTimeIso).getTime();
    const min = target - 60 * 60 * 1000; // -60 minutes
    const max = target + 60 * 60 * 1000; // +60 minutes
    return this.getRides().filter((r) => {
      const t = new Date(r.time).getTime();
      return t >= min && t <= max && this.isSameDay(r.time, targetTimeIso);
    });
  }

  public isSameDay(aIso: string, bIso: string): boolean {
    const a = new Date(aIso);
    const b = new Date(bIso);
    return (
      a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() &&
      a.getDate() === b.getDate()
    );
  }
}
