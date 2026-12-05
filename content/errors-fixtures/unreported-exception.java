class BrokenSaveException extends Exception {
}

void load() throws BrokenSaveException {
    throw new BrokenSaveException();
}

void main() {
    load();
}
