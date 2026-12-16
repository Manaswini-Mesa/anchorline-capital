"""Optional OpenTelemetry tracing (requirements-optional.txt). Off unless OTEL_ENABLED=true."""

import os


def init_tracing(app) -> bool:
    if os.getenv("OTEL_ENABLED", "false").lower() != "true":
        return False
    from opentelemetry import trace
    from opentelemetry.instrumentation.fastapi import FastAPIInstrumentor
    from opentelemetry.sdk.trace import TracerProvider
    from opentelemetry.sdk.trace.export import ConsoleSpanExporter, SimpleSpanProcessor

    provider = TracerProvider()
    provider.add_span_processor(SimpleSpanProcessor(ConsoleSpanExporter()))
    trace.set_tracer_provider(provider)
    FastAPIInstrumentor.instrument_app(app)
    return True
