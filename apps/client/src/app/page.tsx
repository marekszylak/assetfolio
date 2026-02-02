'use client';
import { useRouter } from 'next/navigation';
import { useGetUsersQuery } from '@/store/apiSlice';
import { useAuth } from '@/contexts/AuthContext';
import {
  Box,
  Container,
  Typography,
  Card,
  CardContent,
  Grid,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Alert,
  CircularProgress,
  AppBar,
  Toolbar,
  Button,
} from '@mui/material';
import PeopleIcon from '@mui/icons-material/People';
import LogoutIcon from '@mui/icons-material/Logout';

export default function DashboardPage() {
  const router = useRouter();
  const { signOut } = useAuth();
  const { data: users, error, isLoading } = useGetUsersQuery();

  const handleLogout = async () => {
    await signOut();
    router.replace('/login');
  };

  if (isLoading) return (
    <Box display="flex" justifyContent="center" mt={10}><CircularProgress /></Box>
  );

  return (
    <>
      <AppBar position="static">
        <Toolbar sx={{ justifyContent: 'space-between' }}>
          <Typography variant="h6">AssetFolio</Typography>
          <Button color="inherit" startIcon={<LogoutIcon />} onClick={handleLogout}>
            Wyloguj
          </Button>
        </Toolbar>
      </AppBar>
      <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
        <Typography variant="h4" gutterBottom sx={{ fontWeight: 'bold' }}>
          AssetFolio Overview
        </Typography>

      <Grid container spacing={3}>
        {/* Widżet statystyk */}
        <Grid size={{ xs:12, md:4 }}>
          <Card sx={{ bgcolor: 'primary.main', color: 'white' }}>
            <CardContent>
              <Box display="flex" alignItems="center">
                <PeopleIcon sx={{ mr: 1 }} />
                <Typography variant="h6">Total Users</Typography>
              </Box>
              <Typography variant="h3">{users?.length || 0}</Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Lista użytkowników z bazy */}
        <Grid size={{ xs:12 }}>
          <TableContainer component={Paper}>
            <Typography variant="h6" sx={{ p: 2 }}>System Users</Typography>
            {error && <Alert severity="error">Błąd połączenia z API!</Alert>}
            <Table>
              <TableHead>
                <TableRow sx={{ bgcolor: 'grey.100' }}>
                  <TableCell><strong>ID</strong></TableCell>
                  <TableCell><strong>Email</strong></TableCell>
                  <TableCell><strong>Created At</strong></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {users?.map((user) => (
                  <TableRow key={user.id} hover>
                    <TableCell>{user.id.slice(0, 8)}...</TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>{new Date(user.createdAt).toLocaleDateString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Grid>
      </Grid>
    </Container>
    </>
  );
}