import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
int n=(int)num(d.get("numCourses"));boolean[][] reach=new boolean[n][n];for(Object raw:list(d.get("prerequisites"))){long[] e=arr(raw);reach[(int)e[1]][(int)e[0]]=true;}for(int k=0;k<n;k++)for(int i=0;i<n;i++)if(reach[i][k])for(int j=0;j<n;j++)reach[i][j]|=reach[k][j];List<Object> out=new ArrayList<>();for(Object raw:list(d.get("queries"))){long[] e=arr(raw);out.add(reach[(int)e[0]][(int)e[1]]);}return out;
    }
}
