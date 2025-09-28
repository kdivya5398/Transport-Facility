import { Component, OnInit } from '@angular/core';
import { RideService } from '../../services/ride.service';
import { Ride } from '../../models/ride.model';

@Component({
  selector: 'app-booked-rides',
  templateUrl: './booked-rides.component.html',
  styleUrls: ['./booked-rides.component.css'],
})
export class BookedRidesComponent implements OnInit {
  bookedRides: Ride[] = [];

  constructor(private rs: RideService) {}

  ngOnInit(): void {
    this.bookedRides = this.rs.getBookedRides();
  }
}
