import { Component, OnInit } from '@angular/core';
import { RideService } from './services/ride.service';

@Component({ selector: 'app-root', templateUrl: './app.component.html' })
export class AppComponent implements OnInit {
  constructor(private rs: RideService) {}
  ngOnInit() {
    this.rs.loadInitial();
  }
}
