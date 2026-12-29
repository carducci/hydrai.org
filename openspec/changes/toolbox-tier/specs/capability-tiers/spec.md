# Spec Delta

## Purpose

How the client grades an API by the documents and controls it publishes, and what it tells an
operator about reaching the next rung.

## ADDED Requirements

### Requirement: T4 is a toolbox agents can add to

The client SHALL report T4 when an API meets T3, its entry point names a toolbox with
`hydrai:toolbox`, and the API documents a `POST` on that toolbox: on the link, on a class of the
toolbox, or on the toolbox itself. It MUST NOT send a request to find out.

#### Scenario: A toolbox that takes a POST

- **WHEN** an API on T3 names a toolbox and documents a `POST` on it
- **THEN** the client reports T4 and names no further rung

#### Scenario: Several toolboxes

- **WHEN** an API on T3 names two toolboxes and documents a `POST` on one
- **THEN** the client reports T4

#### Scenario: An untyped toolbox

- **WHEN** an API on T3 names a toolbox without a type and documents a `POST` on `hydrai:Toolbox`
- **THEN** the client reports T4

#### Scenario: A toolbox the entry point does not name

- **WHEN** an API on T3 has a collection that names a toolbox, and its entry point names none
- **THEN** the client reports T3

#### Scenario: A read-only toolbox

- **WHEN** an API on T3 names a toolbox and documents no `POST` on it
- **THEN** the client reports T3 and says the toolbox takes no additions

#### Scenario: No toolbox

- **WHEN** an API on T3 names no toolbox
- **THEN** the client reports T3 and says a toolbox agents can add to is the next rung

#### Scenario: A toolbox on a lower rung

- **WHEN** an API on T2 names a toolbox that takes a `POST`
- **THEN** the client reports T2, and the next rung it names is T3

### Requirement: The ladder shows T4

The ladder shown to an operator SHALL list T4 after T3, marked as reached only at T4.

#### Scenario: The rungs shown

- **WHEN** an API is graded T2
- **THEN** the ladder lists T0 to T4, with T3 and T4 not reached
