from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.auth import get_current_user
from app.db.session import get_db
from app.models.calendar_event import StartupCalendarEvent
from app.models.startup_application import StartupApplication
from app.models.users import User
from app.schemas.calendar_events import (
    CalendarEventCreate,
    CalendarEventResponse,
    CalendarEventUpdate,
)


router = APIRouter()


def validate_application_link(db: Session, user: User, application_id: UUID | None) -> None:
    if application_id is None:
        return
    application = db.query(StartupApplication).filter(
        StartupApplication.id == application_id,
        StartupApplication.user_id == user.id,
    ).first()
    if application is None:
        raise HTTPException(status_code=404, detail="The linked application was not found.")


def get_calendar_event(db: Session, user: User, event_id: UUID) -> StartupCalendarEvent:
    event = db.query(StartupCalendarEvent).filter(
        StartupCalendarEvent.id == event_id,
        StartupCalendarEvent.user_id == user.id,
    ).first()
    if event is None:
        raise HTTPException(status_code=404, detail="Calendar event not found.")
    return event


@router.get("/", response_model=list[CalendarEventResponse])
def list_calendar_events(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return db.query(StartupCalendarEvent).filter(
        StartupCalendarEvent.user_id == current_user.id
    ).order_by(
        StartupCalendarEvent.event_date.asc(),
        StartupCalendarEvent.event_time.asc(),
    ).all()


@router.post("/", response_model=CalendarEventResponse, status_code=status.HTTP_201_CREATED)
def create_calendar_event(
    payload: CalendarEventCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    validate_application_link(db, current_user, payload.application_id)
    event = StartupCalendarEvent(
        user_id=current_user.id,
        application_id=payload.application_id,
        title=payload.title,
        event_type=payload.event_type,
        event_date=payload.event_date,
        event_time=payload.event_time,
        description=payload.description,
    )
    db.add(event)
    db.commit()
    db.refresh(event)
    return event


@router.put("/{event_id}", response_model=CalendarEventResponse)
def update_calendar_event(
    event_id: UUID,
    payload: CalendarEventUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    event = get_calendar_event(db, current_user, event_id)
    updates = payload.model_dump(exclude_unset=True)
    if "application_id" in updates:
        validate_application_link(db, current_user, updates["application_id"])
    for key, value in updates.items():
        setattr(event, key, value)
    db.add(event)
    db.commit()
    db.refresh(event)
    return event


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_calendar_event(
    event_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    event = get_calendar_event(db, current_user, event_id)
    db.delete(event)
    db.commit()
    return None
