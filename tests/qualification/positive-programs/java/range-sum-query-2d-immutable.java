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
List<Object>a=list(d.get("matrix"));int n=a.size(),m=n==0?0:list(a.get(0)).size();long[][]p=new long[n+1][m+1];for(int i=0;i<n;i++)for(int j=0;j<m;j++)p[i+1][j+1]=num(list(a.get(i)).get(j))+p[i][j+1]+p[i+1][j]-p[i][j];List<Long>out=new ArrayList<>();for(Object raw:list(d.get("queries"))){long[]q=arr(raw);int r=(int)q[0],c=(int)q[1],u=(int)q[2]+1,v=(int)q[3]+1;out.add(p[u][v]-p[r][v]-p[u][c]+p[r][c]);}return out;
    }
}
