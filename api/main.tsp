import "@typespec/http";
import "@typespec/openapi";

using Http;
using OpenAPI;

@service(#{ title: "Booking Calendar API" })
@info(#{ version: "1.0.0" })
namespace BookingCalendar;

@route("/healthz")
@get
@operationId("healthz")
op health(): Health;

model Health {
  status: "ok";
}
