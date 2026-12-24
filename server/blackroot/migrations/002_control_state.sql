CREATE TABLE br_online.control_state (
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
 online boolean NOT NULL, chat_enabled boolean NOT NULL
);
REVOKE ALL ON br_online.control_state FROM PUBLIC;
