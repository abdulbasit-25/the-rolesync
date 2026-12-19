from backend.database import (
    EXTERNAL_JOB_INDEX,
    OLD_EXTERNAL_JOB_INDEX,
    external_job_index_is_current,
)


def test_current_external_job_index_is_recognized():
    assert external_job_index_is_current({
        EXTERNAL_JOB_INDEX: {
            "key": [("source", 1), ("externalId", 1)],
            "unique": True,
            "partialFilterExpression": {"externalId": {"$type": "string"}},
        }
    })


def test_sparse_old_index_is_not_treated_as_current():
    assert not external_job_index_is_current({
        OLD_EXTERNAL_JOB_INDEX: {
            "key": [("source", 1), ("externalId", 1)],
            "unique": True,
            "sparse": True,
        }
    })


def test_wrong_partial_index_is_not_treated_as_current():
    assert not external_job_index_is_current({
        EXTERNAL_JOB_INDEX: {
            "key": [("source", 1), ("externalId", 1)],
            "unique": True,
            "partialFilterExpression": {"externalId": {"$exists": True}},
        }
    })
