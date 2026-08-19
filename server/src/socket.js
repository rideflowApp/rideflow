export const setupSocket = (io) => {
  io.on("connection", (socket) => {
    console.log("New client connected:", socket.id);

    // Join role-based room (passenger, driver, admin)
    socket.on("join_role", (role) => {
      socket.join(role);
      console.log(`Socket ${socket.id} joined room: ${role}`);
    });

    socket.on("join_user", (userId) => {
      if (userId) socket.join(`passenger:${userId}`);
    });

    // Driver location update
    socket.on("driver_location", (data) => {
      const { driverId, latitude, longitude } = data;
      io.to("passenger").emit("driver_location_updated", {
        driverId,
        location: { latitude, longitude }
      });
    });

    // Trip accepted
    socket.on("trip_accepted", (data) => {
      const { tripId, driverId, driverDetails } = data;
      io.to("passenger").emit("driver_found", {
        tripId,
        driver: driverDetails
      });
    });

    // Trip status update
    socket.on("trip_status_changed", (data) => {
      const { tripId, status } = data;
      io.emit("trip_status_updated", { tripId, status });
    });

    // Disconnect
    socket.on("disconnect", () => {
      console.log("Client disconnected:", socket.id);
    });
  });
};
